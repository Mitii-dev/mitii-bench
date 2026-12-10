import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync, cpSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { compileChecks } from "../src/compile.js";
import { runAstCheck } from "../src/builtins/ast.js";
import { runAccessibilityCheck } from "../src/builtins/accessibility.js";
import { runLayoutCheck } from "../src/builtins/layout.js";
import { closeSharedBrowsers } from "../src/shared/browser.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "../../..");
const reactStarter = join(repoRoot, "starters/js/react-js");

test("compiles accessibility, layout, and ast checks", () => {
  const checks = compileChecks(
    [
      { accessibility: { entry: "src/App.jsx", standard: "wcag21aa" } },
      { layout: { entry: "src/App.jsx", assertions: [{ noHorizontalOverflow: true }] } },
      { ast: { file: "src/App.jsx", assertions: [{ syntaxValid: true }] } },
    ],
    { expectWorkspaceChanged: false },
  );
  assert.equal(checks.find((c) => c.type === "accessibility")?.label, "accessibility");
  assert.equal(checks.find((c) => c.type === "layout")?.label, "layout");
  assert.equal(checks.find((c) => c.type === "ast")?.file, "src/App.jsx");
});

test("ast check accepts valid syntax and rejects broken source", () => {
  const dir = mkdtempSync(join(tmpdir(), "mitii-bench-ast-"));
  try {
    mkdirSync(join(dir, "src"), { recursive: true });
    writeFileSync(
      join(dir, "src/App.jsx"),
      `import React from "react";\nexport default function App() { return <div>ok</div>; }\n`,
      "utf8",
    );
    const ok = runAstCheck(
      {
        file: "src/App.jsx",
        assertions: [{ syntaxValid: true }, { hasImport: "react" }, { hasExport: "default" }],
      },
      dir,
    );
    assert.equal(ok.passed, true, ok.details);

    writeFileSync(join(dir, "src/App.jsx"), "export default function App( {", "utf8");
    const bad = runAstCheck({ file: "src/App.jsx", assertions: [{ syntaxValid: true }] }, dir);
    assert.equal(bad.passed, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

function preparePage(source) {
  const dir = mkdtempSync(join(tmpdir(), "mitii-bench-quality-"));
  for (const name of ["package.json", "vite.config.js", "index.html"]) {
    const from = join(reactStarter, name);
    if (existsSync(from)) cpSync(from, join(dir, name));
  }
  cpSync(join(reactStarter, "node_modules"), join(dir, "node_modules"), { recursive: true });
  mkdirSync(join(dir, "src"), { recursive: true });
  writeFileSync(join(dir, "src/App.jsx"), source, "utf8");
  return dir;
}

test(
  "accessibility and layout checks pass a labeled form and catch overflow",
  { skip: !existsSync(join(reactStarter, "node_modules", "vite")) },
  async () => {
    const good = preparePage(`export default function App() {
  return (
    <main>
      <h1>Profile</h1>
      <label>
        Email
        <input name="email" />
      </label>
      <button type="button">Save</button>
    </main>
  );
}
`);
    const wide = preparePage(`export default function App() {
  return <div style={{ width: 2000, height: 20 }}>wide</div>;
}
`);
    try {
      const a11y = await runAccessibilityCheck(
        {
          entry: "src/App.jsx",
          standard: "wcag21aa",
          failOn: ["serious", "critical"],
          viewport: { width: 1280, height: 800 },
        },
        good,
      );
      assert.equal(a11y.passed, true, a11y.details);

      const layoutOk = await runLayoutCheck(
        {
          entry: "src/App.jsx",
          viewports: [{ name: "mobile", width: 390, height: 844 }],
          assertions: [{ noHorizontalOverflow: true }],
        },
        good,
      );
      assert.equal(layoutOk.passed, true, layoutOk.details);

      const layoutBad = await runLayoutCheck(
        {
          entry: "src/App.jsx",
          viewports: [{ name: "mobile", width: 390, height: 844 }],
          assertions: [{ noHorizontalOverflow: true }],
        },
        wide,
      );
      assert.equal(layoutBad.passed, false, layoutBad.details);
    } finally {
      await closeSharedBrowsers();
      rmSync(good, { recursive: true, force: true });
      rmSync(wide, { recursive: true, force: true });
    }
  },
);

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync, cpSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { compileChecks } from "../src/compile.js";
import { runVisualCheck } from "../src/builtins/visual.js";
import { runSecurityCheck } from "../src/builtins/security.js";
import { closeSharedBrowsers } from "../src/shared/browser.js";
import { assertCheckModule } from "../src/interfaces/check-module.js";
import * as visual from "../src/builtins/visual.js";
import * as security from "../src/builtins/security.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "../../..");
const reactStarter = join(repoRoot, "starters/js/react-js");

test("visual and security modules match the check interface", () => {
  assert.equal(assertCheckModule(visual, "visual"), true);
  assert.equal(assertCheckModule(security, "security"), true);
  const checks = compileChecks(
    [
      { visual: { entry: "src/App.jsx", baseline: "tests/baselines/home.png" } },
      { security: { scanSecrets: true, paths: ["src"] } },
    ],
    { expectWorkspaceChanged: false },
  );
  assert.equal(checks.find((c) => c.type === "visual")?.label, "visual");
  assert.equal(checks.find((c) => c.type === "security")?.label, "security");
});

test("security check finds a committed secret", () => {
  const dir = mkdtempSync(join(tmpdir(), "mitii-bench-security-"));
  try {
    mkdirSync(join(dir, "src"), { recursive: true });
    writeFileSync(join(dir, "src/ok.js"), "export const name = 'bench';\n", "utf8");
    const clean = runSecurityCheck({ scanSecrets: true, paths: ["src"] }, dir);
    assert.equal(clean.passed, true, clean.details);

    writeFileSync(join(dir, "src/leak.js"), "const api_key = 'abcdefghijklmnop';\n", "utf8");
    const leaked = runSecurityCheck({ scanSecrets: true, paths: ["src"] }, dir);
    assert.equal(leaked.passed, false, leaked.details);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test(
  "visual check matches a captured baseline and rejects a different page",
  { skip: !existsSync(join(reactStarter, "node_modules", "vite")) },
  async () => {
    const dir = mkdtempSync(join(tmpdir(), "mitii-bench-visual-"));
    try {
      for (const name of ["package.json", "vite.config.js", "index.html"]) {
        const from = join(reactStarter, name);
        if (existsSync(from)) cpSync(from, join(dir, name));
      }
      cpSync(join(reactStarter, "node_modules"), join(dir, "node_modules"), { recursive: true });
      mkdirSync(join(dir, "src"), { recursive: true });
      mkdirSync(join(dir, "tests", "baselines"), { recursive: true });
      writeFileSync(
        join(dir, "src/App.jsx"),
        `export default function App() { return <h1>Home</h1>; }\n`,
        "utf8",
      );

      const captured = await runVisualCheck(
        { entry: "src/App.jsx", viewport: { width: 800, height: 600 }, fullPage: true },
        dir,
      );
      assert.equal(captured.passed, true, captured.details);
      const actual = join(captured.artifacts, "actual.png");
      writeFileSync(join(dir, "tests/baselines/home.png"), readFileSync(actual));

      const matched = await runVisualCheck(
        {
          entry: "src/App.jsx",
          baseline: "tests/baselines/home.png",
          viewport: { width: 800, height: 600 },
          fullPage: true,
          maxDiffRatio: 0.01,
        },
        dir,
      );
      assert.equal(matched.passed, true, matched.details);

      writeFileSync(
        join(dir, "src/App.jsx"),
        `export default function App() { return <main style={{ background: "black", color: "white", minHeight: "100vh" }}><h1>Changed</h1><p>Different layout</p></main>; }\n`,
        "utf8",
      );
      const changed = await runVisualCheck(
        {
          entry: "src/App.jsx",
          baseline: "tests/baselines/home.png",
          viewport: { width: 800, height: 600 },
          fullPage: true,
          maxDiffRatio: 0.01,
        },
        dir,
      );
      assert.equal(changed.passed, false, changed.details);
    } finally {
      await closeSharedBrowsers();
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

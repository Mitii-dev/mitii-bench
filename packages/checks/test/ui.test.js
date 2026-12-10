import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync, cpSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import {
  _testOnly_generateUiTestSource,
  _testOnly_toRelativeImport,
  runUiCheck,
} from "../src/ui.js";
import { runPlaywrightUiCheck } from "../src/builtins/ui-playwright.js";
import { closeSharedBrowsers } from "../src/shared/browser.js";
import { compileChecks } from "../src/compile.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "../../..");
const reactStarter = join(repoRoot, "starters/js/react-js");

test("toRelativeImport prefixes from __bench__", () => {
  assert.equal(_testOnly_toRelativeImport("app/page.jsx"), "../app/page.jsx");
  assert.equal(_testOnly_toRelativeImport("./src/App.jsx"), "../src/App.jsx");
});

test("generateUiTestSource embeds entry and steps", () => {
  const src = _testOnly_generateUiTestSource("src/App.jsx", [
    { click: { role: "button", name: "/open/i" } },
    { expect: { testId: "modal" } },
    { press: "Escape" },
    { expectNot: { testId: "modal" } },
    { wait: { testId: "status" } },
    { find: { role: "alert" } },
    { visible: { testId: "panel" } },
  ]);
  assert.match(src, /from "\.\.\/src\/App\.jsx"/);
  assert.match(src, /"testId": "modal"/);
  assert.match(src, /user\.keyboard/);
  assert.match(src, /waitFor/);
  assert.match(src, /"role": "alert"/);
});

test("compile ui + fileMatch shape is stable", () => {
  const [ui] = compileChecks(
    [
      {
        ui: {
          entry: "app/page.jsx",
          testIds: ["shell"],
          steps: [{ click: { testId: "open" } }],
        },
      },
    ],
    { expectWorkspaceChanged: false },
  ).filter((c) => c.type === "ui");
  assert.equal(ui.entry, "app/page.jsx");
  assert.equal(ui.steps.length, 2);
  assert.deepEqual(ui.steps[1], { expect: { testId: "shell" } });
});

test(
  "runUiCheck passes against react starter solution-like page",
  { skip: !existsSync(join(reactStarter, "node_modules", "vitest")) },
  async () => {
    const dir = mkdtempSync(join(tmpdir(), "mitii-bench-ui-"));
    try {
      for (const name of [
        "package.json",
        "package-lock.json",
        "vitest.config.js",
        "vitest.setup.js",
        "vite.config.js",
        "index.html",
      ]) {
        const from = join(reactStarter, name);
        if (existsSync(from)) cpSync(from, join(dir, name));
      }
      cpSync(join(reactStarter, "node_modules"), join(dir, "node_modules"), {
        recursive: true,
      });
      mkdirSync(join(dir, "src"), { recursive: true });
      writeFileSync(
        join(dir, "src/App.jsx"),
        `import { useState } from "react";
export default function App() {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>Open modal</button>
      {open ? (
        <div data-testid="accessible-modal" role="dialog">
          <button type="button" onClick={() => setOpen(false)}>Close</button>
        </div>
      ) : null}
    </div>
  );
}
`,
        "utf8",
      );

      const out = await runUiCheck(
        {
          type: "ui",
          entry: "src/App.jsx",
          timeoutMs: 90000,
          steps: [
            { click: { role: "button", name: "/open modal/i" } },
            { expect: { testId: "accessible-modal" } },
            { click: { role: "button", name: "/close/i" } },
            { expectNot: { testId: "accessible-modal" } },
          ],
        },
        dir,
      );
      assert.equal(out.passed, true, out.details);
      assert.equal(existsSync(join(dir, "__bench__", "declarative-ui.test.jsx")), false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test(
  "runUiCheck supports wait, find, visible, focus, scroll, and enter",
  { skip: !existsSync(join(reactStarter, "node_modules", "vitest")) },
  async () => {
    const dir = mkdtempSync(join(tmpdir(), "mitii-bench-ui-steps-"));
    try {
      for (const name of [
        "package.json",
        "package-lock.json",
        "vitest.config.js",
        "vitest.setup.js",
        "vite.config.js",
        "index.html",
      ]) {
        const from = join(reactStarter, name);
        if (existsSync(from)) cpSync(from, join(dir, name));
      }
      cpSync(join(reactStarter, "node_modules"), join(dir, "node_modules"), {
        recursive: true,
      });
      mkdirSync(join(dir, "src"), { recursive: true });
      writeFileSync(
        join(dir, "src/App.jsx"),
        `import { useState } from "react";
export default function App() {
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (!name) {
          setError("Name is required");
          setStatus("");
          return;
        }
        setError("");
        setTimeout(() => setStatus("Saved " + name), 40);
      }}
    >
      <label>
        Name
        <input
          data-testid="name"
          value={name}
          aria-invalid={error ? "true" : "false"}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <button data-testid="save" type="submit">Save</button>
      <button data-testid="clear" type="button" onClick={() => setName("")}>Clear</button>
      <div data-testid="panel">Panel</div>
      {error ? <p role="alert">{error}</p> : null}
      {error ? <p role="alert">Check the form</p> : null}
      {status ? <p data-testid="status">{status}</p> : null}
    </form>
  );
}
`,
        "utf8",
      );

      const empty = await runUiCheck(
        {
          type: "ui",
          entry: "src/App.jsx",
          timeoutMs: 90000,
          steps: [
            { expect: { testId: "name" } },
            { visible: { testId: "save" } },
            { exists: { testId: "panel" } },
            { notNull: { testId: "clear" } },
            { check: { label: "Name" } },
            { focus: { testId: "name" } },
            { expect: { testId: "name", focused: true } },
            { scroll: { testId: "panel" } },
            { click: { testId: "save" } },
            { find: { role: "alert" } },
            { visible: { role: "alert" } },
            { find: { testId: "name", invalid: true } },
            { expectNot: { testId: "status" } },
          ],
        },
        dir,
      );
      assert.equal(empty.passed, true, empty.details);

      const saved = await runUiCheck(
        {
          type: "ui",
          entry: "src/App.jsx",
          timeoutMs: 90000,
          steps: [
            { type: { testId: "name", value: "alice" } },
            { enter: { testId: "name" } },
            { wait: { testId: "status", visible: true } },
            { find: { testId: "status" } },
            { visible: { testId: "status" } },
            { clear: { testId: "name" } },
            { type: { testId: "name", value: "bob" } },
            { click: { testId: "save" } },
            { wait: 80 },
            { find: { testId: "status" } },
          ],
        },
        dir,
      );
      assert.equal(saved.passed, true, saved.details);
      assert.equal(saved.status, "pass");

      const valued = await runUiCheck(
        {
          type: "ui",
          entry: "src/App.jsx",
          timeoutMs: 90000,
          steps: [
            { type: { testId: "name", value: "alice" } },
            { expect: { testId: "name", value: "alice" } },
            { expect: { testId: "save", enabled: true } },
            { click: { testId: "clear" } },
            { click: { testId: "save" } },
            { find: { role: "alert" } },
            { expect: { role: "alert", count: 2 } },
            { expect: { role: "alert", hasText: "Name is required" } },
          ],
        },
        dir,
      );
      assert.equal(valued.passed, true, valued.details);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test(
  "runPlaywrightUiCheck runs the same steps in Chromium",
  { skip: !existsSync(join(reactStarter, "node_modules", "vite")) },
  async () => {
    const dir = mkdtempSync(join(tmpdir(), "mitii-bench-ui-pw-"));
    try {
      for (const name of [
        "package.json",
        "package-lock.json",
        "vitest.config.js",
        "vitest.setup.js",
        "vite.config.js",
        "index.html",
      ]) {
        const from = join(reactStarter, name);
        if (existsSync(from)) cpSync(from, join(dir, name));
      }
      cpSync(join(reactStarter, "node_modules"), join(dir, "node_modules"), {
        recursive: true,
      });
      mkdirSync(join(dir, "src"), { recursive: true });
      writeFileSync(
        join(dir, "src/App.jsx"),
        `import { useState } from "react";
export default function App() {
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        setStatus("Saved " + name);
      }}
    >
      <label>
        Name
        <input data-testid="name" value={name} onChange={(event) => setName(event.target.value)} />
      </label>
      <button data-testid="save" type="submit">Save</button>
      {status ? <p data-testid="status">{status}</p> : null}
    </form>
  );
}
`,
        "utf8",
      );

      const out = await runPlaywrightUiCheck(
        {
          type: "ui",
          entry: "src/App.jsx",
          engine: "playwright",
          timeoutMs: 60000,
          viewport: { width: 1280, height: 800 },
          steps: [
            { expect: { label: "Name" } },
            { type: { label: "Name", value: "alice" } },
            { expect: { testId: "name", value: "alice" } },
            { click: { role: "button", name: "Save" } },
            { find: { testId: "status" } },
            { visible: { testId: "status" } },
            { expect: { testId: "status", hasText: "Saved alice" } },
          ],
        },
        dir,
      );
      assert.equal(out.passed, true, out.details);
      assert.equal(out.status, "pass");
      assert.equal(out.engine, "playwright");
    } finally {
      await closeSharedBrowsers();
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync, cpSync, readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { runUiCheck } from "../src/ui.js";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "../../..");
const reactStarter = join(repoRoot, "starters/js/react-js");
const caseDir = join(repoRoot, "cases/js/tasks/frontend/react/forms/antd-form-validation");
const solutionApp = join(caseDir, "solution/src/App.jsx");

const validSubmit = [
  { type: { testId: "antd-username", value: "alice" } },
  { type: { testId: "antd-age", value: 18 } },
  { click: { testId: "antd-submit" } },
  { find: { testId: "antd-form-status" } },
  { visible: { testId: "antd-form-status" } },
];

const emptySubmit = [
  { click: { testId: "antd-submit" } },
  { find: { testId: "antd-username", invalid: true } },
  { find: { testId: "antd-age", invalid: true } },
  { expectNot: { testId: "antd-form-status" } },
];

function prepareWorkspace() {
  const dir = mkdtempSync(join(tmpdir(), "mitii-bench-antd-grader-"));
  for (const name of [
    "package.json",
    "package-lock.json",
    "vitest.config.js",
    "vite.config.js",
    "index.html",
  ]) {
    const from = join(reactStarter, name);
    if (existsSync(from)) cpSync(from, join(dir, name));
  }
  cpSync(join(reactStarter, "node_modules"), join(dir, "node_modules"), { recursive: true });
  cpSync(join(caseDir, "seed/vitest.setup.js"), join(dir, "vitest.setup.js"));
  mkdirSync(join(dir, "src"), { recursive: true });
  cpSync(solutionApp, join(dir, "src/App.jsx"));
  const install = spawnSync("npm", ["install", "antd@5", "--no-fund", "--no-audit"], {
    cwd: dir,
    encoding: "utf8",
    env: { ...process.env, CI: "1" },
  });
  if (install.status !== 0) {
    throw new Error(`antd install failed: ${install.stderr || install.stdout}`);
  }
  return dir;
}

test(
  "antd grader accepts the reference solution and rejects known-bad mutations",
  { skip: !existsSync(join(reactStarter, "node_modules", "vitest")) || !existsSync(solutionApp) },
  async () => {
    const dir = prepareWorkspace();
    try {
      const reference = await runUiCheck(
        { type: "ui", entry: "src/App.jsx", timeoutMs: 90000, steps: validSubmit },
        dir,
      );
      assert.equal(reference.passed, true, reference.details);

      const original = readFileSync(join(dir, "src/App.jsx"), "utf8");

      writeFileSync(
        join(dir, "src/App.jsx"),
        original.replace(
          '{status ? <p data-testid="antd-form-status">{status}</p> : null}',
          "",
        ),
        "utf8",
      );
      const missingStatus = await runUiCheck(
        { type: "ui", entry: "src/App.jsx", timeoutMs: 90000, steps: validSubmit },
        dir,
      );
      assert.equal(missingStatus.passed, false, "missing success status should fail");
      assert.equal(missingStatus.status, "fail");

      writeFileSync(
        join(dir, "src/App.jsx"),
        original
          .replace("onFinish={onFinish}", 'onFinish={() => setStatus("Saved")}')
          .replace(
            '{status ? <p data-testid="antd-form-status">{status}</p> : null}',
            '<p data-testid="antd-form-status">{status || "Saved"}</p>',
          ),
        "utf8",
      );
      const alwaysSuccess = await runUiCheck(
        { type: "ui", entry: "src/App.jsx", timeoutMs: 90000, steps: emptySubmit },
        dir,
      );
      assert.equal(alwaysSuccess.passed, false, "success on empty submit should fail");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

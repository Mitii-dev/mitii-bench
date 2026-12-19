import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadTaskDir } from "../src/loader.js";
import { runProcess } from "../src/process.js";
import { dryRunTask } from "../src/runner.js";
import { initGitWorkspace } from "../src/workspace.js";
import { resolveChangedCases } from "../../../scripts/pr-eval-cases.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const gitCaseDir = join(root, "cases/js/tasks/ops/git/unstage-and-discard");

test("initGitWorkspace creates baseline commit and excludes .mitii from git clean -fd", async () => {
  const dir = mkdtempSync(join(tmpdir(), "mitii-bench-git-"));
  try {
    writeFileSync(join(dir, "index.js"), "export const a = 1;\n", "utf8");
    await initGitWorkspace(dir);

    mkdirSync(join(dir, ".mitii/logs"), { recursive: true });
    writeFileSync(join(dir, ".mitii/logs/session.jsonl"), "{}\n", "utf8");
    writeFileSync(join(dir, "scratch.txt"), "remove me\n", "utf8");

    const clean = await runProcess({
      command: "git",
      args: ["clean", "-fd"],
      cwd: dir,
      timeoutMs: 15000,
    });
    assert.equal(clean.exitCode, 0);
    assert.equal(existsSync(join(dir, "scratch.txt")), false);
    assert.equal(existsSync(join(dir, ".mitii/logs/session.jsonl")), true);

    const status = await runProcess({
      command: "git",
      args: ["status", "--porcelain"],
      cwd: dir,
      timeoutMs: 15000,
    });
    assert.equal(status.exitCode, 0);
    assert.equal(status.stdout.trim(), "");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("loadTaskDir loads multi-step git case without top-level prompt.md", () => {
  const task = loadTaskDir(gitCaseDir, root);
  assert.equal(task.id, "ops-git-unstage-and-discard-node");
  assert.equal(task.setup?.git, true);
  assert.ok(task.setup?.script);
  assert.equal(task.steps?.length, 2);
  assert.deepEqual(
    task.steps.map((s) => s.id),
    ["unstage", "discard"],
  );
  assert.ok(task.prompt.includes("Unstage"));
  assert.equal(task.steps[0].expectWorkspaceChanged, false);
  assert.ok(!task.steps[0].checks.some((c) => c.type === "workspace_unchanged"));
  assert.ok(!task.steps[0].checks.some((c) => c.type === "workspace_changed"));
});

test("dryRunTask executes multi-step git continuation case in one workspace", async () => {
  const report = await dryRunTask("ops-git-unstage-and-discard-node", {
    keep: false,
    runId: `test-git-${Date.now()}`,
  });
  assert.equal(report.passed, true, JSON.stringify(report.steps, null, 2));
  assert.equal(report.steps?.length, 2);
  assert.equal(report.steps[0].id, "unstage");
  assert.equal(report.steps[0].passed, true);
  assert.equal(report.steps[1].id, "discard");
  assert.equal(report.steps[1].passed, true);
});

test("dryRunTask stops on first failing step when stopOnFail is default", async () => {
  const caseDir = mkdtempSync(join(tmpdir(), "mitii-bench-step-fail-"));
  try {
    writeFileSync(join(caseDir, "README.md"), "# Step fail test\n", "utf8");
    writeFileSync(
      join(caseDir, "task.yaml"),
      `id: test-step-stop-on-fail
title: "Stop on fail"
ecosystem: js
starter: node
family: repair
difficulty: easy
category: ops
steps:
  - id: first
    prompt: "Fail first step"
    solutionScript: "true"
    checks:
      - workspace_unchanged: true
      - command:
          run: "false"
  - id: second
    prompt: "Should not run"
    solutionScript: "true"
    checks:
      - workspace_unchanged: true
`,
      "utf8",
    );
    const report = await dryRunTask(caseDir, {
      keep: false,
      runId: `test-fail-${Date.now()}`,
    });
    assert.equal(report.passed, false);
    assert.equal(report.steps?.length, 1);
    assert.equal(report.steps[0].id, "first");
    assert.equal(report.steps[0].passed, false);
  } finally {
    rmSync(caseDir, { recursive: true, force: true });
  }
});

test("resolveChangedCases detects multi-step git case", () => {
  const res = resolveChangedCases(root, [
    "cases/js/tasks/ops/git/unstage-and-discard/task.yaml",
  ]);
  assert.deepEqual(
    res.cases.map((c) => c.id),
    ["ops-git-unstage-and-discard-node"],
  );
  assert.equal(res.needsBrowser, false);
});

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const cli = join(dirname(fileURLToPath(import.meta.url)), "../src/cli.js");

function runCli(args, cwd) {
  return spawnSync(process.execPath, [cli, ...args], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 10_000,
  });
}

function makeRepo() {
  const root = mkdtempSync(join(tmpdir(), "case-new-"));
  writeFileSync(join(root, "pnpm-workspace.yaml"), "packages: []\n");
  mkdirSync(join(root, "cases"), { recursive: true });
  mkdirSync(join(root, "starters", "js", "react-js"), { recursive: true });
  return root;
}

test("case:new --help prints usage without asking anything", () => {
  const root = makeRepo();
  try {
    const result = runCli(["case:new", "--help"], root);
    assert.equal(result.error, undefined, "process did not hang");
    assert.equal(result.status, 0);
    assert.match(result.stdout, /pnpm case:new \[flags\]/);
    assert.ok(!existsSync(join(root, "cases", "js")), "no case was created");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("case:new without a terminal uses defaults instead of waiting for answers", () => {
  const root = makeRepo();
  try {
    const result = runCli(["case:new"], root);
    assert.equal(result.error, undefined, "process did not hang");
    assert.equal(result.status, 0, result.stderr);
    assert.ok(
      existsSync(
        join(root, "cases", "js", "tasks", "frontend", "react", "widgets", "my-new-case", "task.yaml"),
      ),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dryRunTask } from "../src/runner.js";

test("dry-run applies seed before solution", async () => {
  const caseDir = mkdtempSync(join(tmpdir(), "mitii-seed-"));
  try {
    mkdirSync(join(caseDir, "seed"), { recursive: true });
    mkdirSync(join(caseDir, "solution"), { recursive: true });

    writeFileSync(
      join(caseDir, "task.yaml"),
      `id: seed-overlay-smoke
title: "Seed overlay smoke"
ecosystem: js
starter: ts-lib
family: repair
difficulty: easy
category: repair
language: javascript
tags: [smoke]
timeoutSec: 60
promptFile: prompt.md
checks:
  - contains:
      file: seed-only.txt
      text: from-seed
  - contains:
      file: shared.txt
      text: from-solution
`,
    );
    writeFileSync(join(caseDir, "prompt.md"), "Fix the seeded workspace.\n");
    writeFileSync(join(caseDir, "README.md"), "# Seed overlay smoke\n");
    writeFileSync(join(caseDir, "seed", "seed-only.txt"), "from-seed\n");
    writeFileSync(join(caseDir, "seed", "shared.txt"), "from-seed\n");
    writeFileSync(join(caseDir, "solution", "shared.txt"), "from-solution\n");

    const report = await dryRunTask(caseDir, {
      runId: `seed-test-${Date.now()}`,
      keep: false,
    });

    assert.equal(report.passed, true, JSON.stringify(report.checks, null, 2));
    assert.ok(
      report.checks.some((c) => c.type === "workspace_changed" && c.passed),
      "workspace_changed should see solution diverge from seed",
    );
  } finally {
    rmSync(caseDir, { recursive: true, force: true });
  }
});

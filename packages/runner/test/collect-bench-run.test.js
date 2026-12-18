import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { collectBenchRun } from "../../../scripts/collect-bench-run.mjs";

function makeFixtureRepo() {
  const dir = mkdtempSync(join(tmpdir(), "mitii-bench-collect-"));
  mkdirSync(join(dir, ".generated", "catalog"), { recursive: true });
  writeFileSync(
    join(dir, ".generated", "catalog", "catalog.json"),
    JSON.stringify({
      schemaVersion: 4,
      version: "0.0.2",
      tasks: [
        { id: "case-a", title: "Case A", category: "frontend", starter: "react-js", tags: ["react"] },
        { id: "case-b", title: "Case B", category: "backend", starter: "node", tags: ["node"] },
        { id: "case-c", title: "Case C", category: "backend", starter: "node", tags: ["node"] },
      ],
    }),
  );

  mkdirSync(join(dir, "reports", "runs", "run-1", "cases"), { recursive: true });
  writeFileSync(
    join(dir, "reports", "runs", "run-1", "cases", "case-a.json"),
    JSON.stringify({
      id: "case-a",
      starter: "react-js",
      mode: "agent",
      passed: true,
      workspace: "/tmp/secret-runner-path",
      agent: { exitCode: 0, durationMs: 12000, totalTokens: 1500, toolCalls: 4 },
      checks: [{ type: "build", label: "build", passed: true, durationMs: 500 }],
    }),
  );
  mkdirSync(join(dir, "reports", "runs", "run-2", "cases"), { recursive: true });
  writeFileSync(
    join(dir, "reports", "runs", "run-2", "cases", "case-b.json"),
    JSON.stringify({
      id: "case-b",
      starter: "node",
      mode: "agent",
      passed: false,
      workspace: "/tmp/secret-runner-path-2",
      agent: { exitCode: 1, durationMs: 8000, totalTokens: 900, toolCalls: 2 },
      checks: [{ type: "http", label: "http", passed: false, durationMs: 100, details: "x".repeat(3000) }],
    }),
  );
  return dir;
}

test("collectBenchRun aggregates reports, strips workspace, truncates details, and updates index", () => {
  const repo = makeFixtureRepo();
  const out = mkdtempSync(join(tmpdir(), "mitii-bench-out-"));
  try {
    mkdirSync(join(out, "runs"), { recursive: true });
    writeFileSync(
      join(out, "runs", "index.json"),
      JSON.stringify({ schemaVersion: 1, runs: [{ runId: "old-run", passed: 1, total: 1 }] }),
    );

    const { summary, fullRun } = collectBenchRun({
      repoRoot: repo,
      outDir: out,
      runId: "2026-12-17T00-00-00Z-5",
      mode: "agent",
      mitiiVersion: "2.12.16",
      model: "gpt-4.1-mini",
      benchSha: "abcdef1234567890",
      elapsedSec: 25,
    });

    assert.equal(summary.passed, 1);
    assert.equal(summary.failed, 2);
    assert.equal(summary.total, 3);
    assert.equal(summary.passRate, 33.3);
    assert.equal(summary.totalTokens, 2400);
    assert.equal(summary.durationMs, 25000);
    assert.equal(summary.benchSha, "abcdef123456");

    const caseA = fullRun.cases.find((c) => c.id === "case-a");
    assert.equal("workspace" in caseA, false);

    const caseB = fullRun.cases.find((c) => c.id === "case-b");
    assert.ok(caseB.checks[0].details.length < 2100);
    assert.match(caseB.checks[0].details, /truncated/);

    const caseC = fullRun.cases.find((c) => c.id === "case-c");
    assert.equal(caseC.passed, false);
    assert.match(caseC.error, /No report generated/);

    const index = JSON.parse(readFileSync(join(out, "runs", "index.json"), "utf8"));
    assert.deepEqual(
      index.runs.map((r) => r.runId),
      ["2026-12-17T00-00-00Z-5", "old-run"],
    );

    const catalog = JSON.parse(readFileSync(join(out, "catalog.json"), "utf8"));
    assert.equal(catalog.count, 3);

    // Re-running with same runId replaces instead of duplicating
    collectBenchRun({ repoRoot: repo, outDir: out, runId: "2026-12-17T00-00-00Z-5" });
    const indexAfter = JSON.parse(readFileSync(join(out, "runs", "index.json"), "utf8"));
    assert.equal(indexAfter.runs.length, 2);
  } finally {
    rmSync(repo, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

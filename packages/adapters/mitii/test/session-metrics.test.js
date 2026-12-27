import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readMitiiSessionMetrics } from "../src/index.js";

test("readMitiiSessionMetrics treats duration 0 as missing and reads path fields", () => {
  const root = mkdtempSync(join(tmpdir(), "mitii-metrics-"));
  const logs = join(root, ".mitii", "logs");
  mkdirSync(logs, { recursive: true });
  const file = join(logs, "12-23-2026-14-01-thread_abc.jsonl");
  writeFileSync(
    file,
    [
      JSON.stringify({ kind: "run_start", at: "2026-12-23T20:01:28.048Z", mode: "agent" }),
      JSON.stringify({
        kind: "event",
        type: "decision_made",
        route: "execute",
        planningDepth: "none",
        plateId: "execute_fast_path",
        taskBand: "small",
        taskSizeSource: "default",
      }),
      JSON.stringify({
        kind: "run_end",
        at: "2026-12-23T20:07:17.064Z",
        durationMs: 0,
        route: "execute",
        planningDepth: "none",
        plateId: "execute_fast_path",
        taskBand: "small",
        taskSizeSource: "default",
        outcomeClass: "model_fault",
        status: "completed",
        usage: { inputTokens: 10, outputTokens: 2, modelCalls: 1, toolCalls: 1 },
      }),
    ].join("\n"),
  );
  try {
    const metrics = readMitiiSessionMetrics(root);
    assert.ok(metrics);
    assert.ok(metrics.durationMs > 0);
    assert.equal(metrics.planningDepth, "none");
    assert.equal(metrics.taskBand, "small");
    assert.equal(metrics.taskSizeSource, "default");
    assert.equal(metrics.outcomeClass, "model_fault");
    assert.deepEqual(metrics.routes, ["execute"]);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("readMitiiSessionMetrics prefers session wall clock over a resume segment", () => {
  const root = mkdtempSync(join(tmpdir(), "mitii-metrics-wall-"));
  const logs = join(root, ".mitii", "logs");
  mkdirSync(logs, { recursive: true });
  const file = join(logs, "12-23-2026-16-09-thread_wall.jsonl");
  writeFileSync(
    file,
    [
      JSON.stringify({ kind: "run_start", at: "2026-12-23T22:09:28.389Z", mode: "agent" }),
      JSON.stringify({
        kind: "run_end",
        at: "2026-12-23T22:14:34.722Z",
        durationMs: 48444,
        status: "completed",
        usage: { inputTokens: 10, outputTokens: 2 },
      }),
    ].join("\n"),
  );
  try {
    const metrics = readMitiiSessionMetrics(root);
    assert.ok(metrics);
    assert.equal(metrics.durationMs, Date.parse("2026-12-23T22:14:34.722Z") - Date.parse("2026-12-23T22:09:28.389Z"));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("readMitiiSessionMetrics sums resume-segment token usage", () => {
  const root = mkdtempSync(join(tmpdir(), "mitii-metrics-tokens-"));
  const logs = join(root, ".mitii", "logs");
  mkdirSync(logs, { recursive: true });
  const file = join(logs, "12-23-2026-16-24-thread_tokens.jsonl");
  writeFileSync(
    file,
    [
      JSON.stringify({ kind: "run_start", at: "2026-12-23T22:24:50.000Z", mode: "agent" }),
      JSON.stringify({
        kind: "event",
        type: "terminal",
        status: "suspended",
        usage: { inputTokens: 100, outputTokens: 10, modelCalls: 4, toolCalls: 8, loopIterations: 4 },
      }),
      JSON.stringify({
        kind: "event",
        type: "terminal",
        status: "completed",
        usage: { inputTokens: 40, outputTokens: 5, modelCalls: 3, toolCalls: 2, loopIterations: 3 },
      }),
      JSON.stringify({
        kind: "run_end",
        at: "2026-12-23T22:30:47.000Z",
        durationMs: 19472,
        status: "completed",
        usage: { inputTokens: 40, outputTokens: 5, modelCalls: 3, toolCalls: 2 },
      }),
    ].join("\n"),
  );
  try {
    const metrics = readMitiiSessionMetrics(root);
    assert.equal(metrics.inputTokens, 140);
    assert.equal(metrics.outputTokens, 15);
    assert.equal(metrics.totalTokens, 155);
    assert.equal(metrics.modelCalls, 7);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

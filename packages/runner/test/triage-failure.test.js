import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyDeterministic,
  parseJudgeJson,
  renderTriageMarkdown,
} from "../../../scripts/triage-failure.mjs";

test("Stage 1: dry-run failure -> test_case_issue", () => {
  const res = classifyDeterministic({
    dryReport: { passed: false, checks: [{ type: "build", passed: false, details: "syntax err" }] },
    agentReport: null,
  });
  assert.equal(res.verdict, "test_case_issue");
  assert.equal(res.stage, "deterministic");
});

test("Stage 1: REPL banner in agent log -> infra_or_cli_issue", () => {
  const res = classifyDeterministic({
    dryReport: { passed: true },
    agentReport: {
      passed: false,
      agent: { exitCode: 0, modelCalls: null },
      checks: [{ type: "build", passed: true }],
    },
    agentLog: "Commands: /help · /init\nmitii › FAIL",
  });
  assert.equal(res.verdict, "infra_or_cli_issue");
  assert.equal(res.confidence, "high");
});

test("Stage 1: 0 model calls -> infra_or_cli_issue", () => {
  const res = classifyDeterministic({
    dryReport: { passed: true },
    agentReport: {
      passed: false,
      agent: { exitCode: 0, modelCalls: 0, skipped: false },
      checks: [{ type: "build", passed: true }],
    },
  });
  assert.equal(res.verdict, "infra_or_cli_issue");
});

test("Stage 1: only .mitii/* changed -> infra_or_cli_issue", () => {
  const res = classifyDeterministic({
    dryReport: { passed: true },
    agentReport: {
      passed: false,
      agent: { exitCode: 0, modelCalls: null },
      checks: [
        { type: "workspace_changed", passed: true, details: ".mitii/modes.json" },
        { type: "build", passed: true },
      ],
    },
  });
  assert.equal(res.verdict, "infra_or_cli_issue");
});

test("Stage 1: timeout -> infra_or_cli_issue", () => {
  const res = classifyDeterministic({
    dryReport: { passed: true },
    agentReport: { passed: false, agent: { timedOut: true, durationMs: 300000 }, checks: [] },
  });
  assert.equal(res.verdict, "infra_or_cli_issue");
});

test("Stage 1: agent build failed -> mitii_issue", () => {
  const res = classifyDeterministic({
    dryReport: { passed: true },
    agentReport: {
      passed: false,
      agent: { exitCode: 0, modelCalls: 5 },
      checks: [
        { type: "workspace_changed", passed: true, details: "src/App.jsx" },
        { type: "build", passed: false, details: "Cannot find module foo" },
      ],
    },
  });
  assert.equal(res.verdict, "mitii_issue");
});

test("Stage 1: dry-run passed + agent built + test failed -> escalates to Stage 2 (null)", () => {
  const res = classifyDeterministic({
    dryReport: { passed: true },
    agentReport: {
      passed: false,
      agent: { exitCode: 0, modelCalls: 14 },
      checks: [
        { type: "workspace_changed", passed: true, details: "package.json, src/App.jsx" },
        { type: "build", passed: true },
        { type: "browser", passed: true },
        { type: "test", passed: false, details: "Failed Tests 4" },
      ],
    },
  });
  assert.equal(res, null);
});

test("parseJudgeJson strips fences and validates fields", () => {
  const parsed = parseJudgeJson(
    '```json\n{"verdict":"test_case_issue","confidence":"high","reason":"Ambiguous prompt","evidence":["quote 1"],"suggested_fix":"Clarify /docs/."}\n```',
  );
  assert.equal(parsed.verdict, "test_case_issue");
  assert.equal(parsed.confidence, "high");
  assert.deepEqual(parsed.evidence, ["quote 1"]);
});

test("renderTriageMarkdown produces sticky marker, summary table, and triage card", () => {
  const md = renderTriageMarkdown({
    recipeVersion: "v1",
    mitiiVersion: "2.12.16",
    evalModel: "qwen4-35b-a3b",
    summaries: [
      {
        id: "case-a",
        starter: "react-js",
        outcome: "FAIL",
        dryRun: "pass",
        agent: "FAIL",
        checksPassed: 6,
        checksTotal: 7,
        modelCalls: 14,
        toolCalls: 17,
        totalTokens: 198614,
      },
    ],
    triages: [
      {
        id: "case-a",
        stage: "llm-judge",
        judgeModel: "qwen4-35b-a3b",
        verdict: "test_case_issue",
        confidence: "high",
        reason: "Prompt did not say whether to exclude docs.",
        evidence: ["prompt says matched URL segments"],
        suggested_fix: "State that segments after /docs/ should be rendered.",
      },
    ],
  });
  assert.match(md, /<!-- mitii-bench-pr-triage -->/);
  assert.match(md, /\| `case-a` \| `react-js` \| \*\*FAIL\*\* \| pass \| FAIL \| 6\/7 \| 14\/17 \| 198,614 \|/);
  assert.match(md, /Test Case Issue/);
});

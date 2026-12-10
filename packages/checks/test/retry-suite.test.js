import test from "node:test";
import assert from "node:assert/strict";
import { runCheckSuite } from "../src/verify/run-suite.js";
import { registerCheck } from "../src/verify/index.js";
import { classifyRetry } from "../src/verify/classify-retry.js";
import { shouldRetry } from "../src/verify/retry-policy.js";

test("retry helpers keep first-run failure when a later attempt passes", () => {
  assert.equal(shouldRetry({ passed: false, status: "fail" }, 0, 1), true);
  assert.equal(shouldRetry({ passed: false, status: "error" }, 0, 1), false);
  const classified = classifyRetry(
    { passed: false, status: "fail", details: "first" },
    [{ passed: true, status: "pass", details: "retry" }],
  );
  assert.equal(classified.passed, false);
  assert.equal(classified.status, "flaky");
  assert.equal(classified.firstRunPassed, false);
  assert.equal(classified.attempts, 2);
});

test("suite records duration and marks a flaky retry without changing first-run score", async () => {
  let calls = 0;
  registerCheck("flaky_probe", async () => {
    calls += 1;
    return calls === 1
      ? { passed: false, status: "fail", details: "first run" }
      : { passed: true, status: "pass", details: "retry" };
  });

  const results = await runCheckSuite(
    [{ type: "flaky_probe", label: "flaky_probe" }],
    { workspace: process.cwd() },
    { retries: 1 },
  );

  assert.equal(results.length, 1);
  assert.equal(results[0].passed, false);
  assert.equal(results[0].status, "flaky");
  assert.equal(results[0].firstRunPassed, false);
  assert.equal(results[0].attempts, 2);
  assert.equal(typeof results[0].durationMs, "number");
});

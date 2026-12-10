import { createSuiteState } from "../shared/suite.js";
import { verifyCheck } from "./index.js";
import { withDuration } from "./with-duration.js";
import { shouldRetry } from "./retry-policy.js";
import { classifyRetry } from "./classify-retry.js";

/**
 * Run checks with shared suite lifecycle (start/stop). Always cleans up servers.
 *
 * @param {object[]} checks
 * @param {object} baseContext - workspace, before, after, output, agentExitCode
 * @param {{
 *   beforeCheck?: (check, context) => Promise<object|null|undefined>,
 *   retries?: number,
 * }} [options]
 */
export async function runCheckSuite(checks, baseContext, options = {}) {
  const suite = createSuiteState();
  const context = { ...baseContext, suite };
  const retries = options.retries ?? 0;
  const results = [];
  try {
    for (const check of checks ?? []) {
      if (options.beforeCheck) {
        const early = await options.beforeCheck(check, context);
        if (early) {
          results.push(withDuration(early, Date.now()));
          continue;
        }
      }
      results.push(await runOne(check, context, retries));
    }
  } finally {
    await suite.cleanup();
  }
  return results;
}

async function runOne(check, context, retries) {
  const startedAt = Date.now();
  const first = withDuration(await verifyCheck(check, context), startedAt);
  const later = [];
  let attempt = 0;
  while (shouldRetry(later.at(-1) ?? first, attempt, retries)) {
    attempt += 1;
    const retryStarted = Date.now();
    later.push(withDuration(await verifyCheck(check, context), retryStarted));
  }
  if (later.length === 0) {
    return { ...first, firstRunPassed: Boolean(first.passed), attempts: 1 };
  }
  return classifyRetry(first, later);
}

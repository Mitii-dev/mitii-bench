/**
 * Shared result shape for check verifiers.
 *
 * passed: boolean used by the current scorer
 * status: pass | fail | timeout | error | skipped | flaky
 * details: short human-readable summary
 * artifacts: optional directory of evidence files
 */
export function isCheckResult(value) {
  return Boolean(
    value &&
      typeof value === "object" &&
      typeof value.passed === "boolean" &&
      (value.details == null || typeof value.details === "string"),
  );
}

export function classifyRetry(first, later) {
  const attempts = [first, ...later];
  const retryPassed = later.some((item) => item.passed);
  if (!first.passed && retryPassed) {
    return {
      ...first,
      passed: false,
      status: "flaky",
      firstRunPassed: false,
      attempts: attempts.length,
      retryPassed: true,
    };
  }
  return {
    ...first,
    firstRunPassed: Boolean(first.passed),
    attempts: attempts.length,
    retryPassed,
  };
}

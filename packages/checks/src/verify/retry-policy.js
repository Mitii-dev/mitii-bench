export function shouldRetry(result, attempt, retries) {
  if (result.passed) return false;
  if (result.status === "error") return false;
  return attempt < retries;
}

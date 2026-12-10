export function withDuration(result, startedAt) {
  return {
    ...result,
    durationMs: result.durationMs ?? Date.now() - startedAt,
  };
}

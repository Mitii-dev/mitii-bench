/**
 * Encode case count as X.Y.Z where each segment is base-100 (0–99).
 *
 *   98  → 0.0.98
 *   99  → 0.0.99
 *  100  → 0.1.0
 * 9999  → 0.99.99
 *10000  → 1.0.0
 */
export function versionFromCaseCount(count) {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  const major = Math.floor(n / 10000);
  const minor = Math.floor((n % 10000) / 100);
  const patch = n % 100;
  return `${major}.${minor}.${patch}`;
}

/** Inverse of versionFromCaseCount (best-effort). */
export function caseCountFromVersion(version) {
  const m = String(version ?? "").match(/^(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return null;
  return Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
}

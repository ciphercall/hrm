/**
 * Helpers for poll intervals that back off on HTTP 429.
 */

export function isRateLimitError(error) {
  return (
    error?.isRateLimited === true ||
    error?.response?.status === 429 ||
    Number(error?.status) === 429
  );
}

/**
 * Returns milliseconds to wait before the next poll after a 429.
 */
export function rateLimitCooldownMs(error, fallbackMs = 60_000) {
  const header = error?.response?.headers?.["retry-after"];
  const seconds = header ? Number(header) : NaN;
  if (!Number.isNaN(seconds) && seconds > 0) {
    return Math.min(Math.max(seconds * 1000, 5_000), 120_000);
  }
  return fallbackMs;
}

const LAG_PATTERN = /header not found|missing or invalid parameters|http request failed|503|502|429|timeout|fetch failed|network/i;

/**
 * Public RPCs sit behind load balancers, so a read issued right after a receipt can land on a node
 * that has not seen the block yet ("header not found") or briefly rate-limit us. Lag-type errors
 * are retried patiently (~60 s); anything else (e.g. a genuine revert) only a few times, so real
 * errors still surface quickly.
 */
export async function withRetry<T>(fn: () => Promise<T>, opts: { lagTries?: number; otherTries?: number; delayMs?: number } = {}): Promise<T> {
  const { lagTries = 30, otherTries = 3, delayMs = 2000 } = opts;
  let attempt = 0;
  for (;;) {
    try {
      return await fn();
    } catch (e) {
      attempt++;
      const text = `${(e as Error)?.message ?? ""} ${(e as { details?: string })?.details ?? ""}`;
      const limit = LAG_PATTERN.test(text) ? lagTries : otherTries;
      if (attempt >= limit) throw e;
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

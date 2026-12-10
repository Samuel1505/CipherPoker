/** Mirrors HandCategory in smartcontract/src/referencePokerEvaluator.ts. */
export const HAND_CATEGORIES = [
  "High card",
  "One pair",
  "Two pair",
  "Three of a kind",
  "Straight",
  "Flush",
  "Full house",
  "Four of a kind",
  "Straight flush",
] as const;

/**
 * Score layout (see encodeExpectedScore in the Sepolia deal test):
 * category, then five tie-breaker bytes → score = category << 40 | tiebreakers.
 */
export function categoryFromScore(score: bigint): string {
  const idx = Number(score >> 40n);
  return HAND_CATEGORIES[idx] ?? `Unknown (${idx})`;
}

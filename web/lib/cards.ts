/**
 * Card id encoding. Source of truth: smartcontract/src/referencePokerEvaluator.ts
 *   rank = floor(id / 4) + 2   (2..14, 14 = Ace)
 *   suit = id % 4
 * The contract only distinguishes suits for flush detection, so the suit-to-symbol
 * mapping below is purely presentational.
 */
export const SUITS = ["clubs", "diamonds", "hearts", "spades"] as const;
export type Suit = (typeof SUITS)[number];

export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface DecodedCard {
  id: number;
  rank: Rank;
  suit: Suit;
}

export function decodeCard(id: number): DecodedCard {
  if (!Number.isInteger(id) || id < 0 || id > 51) {
    throw new RangeError(`card id out of range: ${id}`);
  }
  return { id, rank: (Math.floor(id / 4) + 2) as Rank, suit: SUITS[id % 4] };
}

export function rankLabel(rank: Rank): string {
  if (rank === 14) return "A";
  if (rank === 13) return "K";
  if (rank === 12) return "Q";
  if (rank === 11) return "J";
  return String(rank);
}

export const isRedSuit = (suit: Suit) => suit === "hearts" || suit === "diamonds";

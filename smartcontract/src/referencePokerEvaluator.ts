export enum HandCategory {
  HighCard,
  OnePair,
  TwoPair,
  ThreeOfAKind,
  Straight,
  Flush,
  FullHouse,
  FourOfAKind,
  StraightFlush,
}

export type HandRank = [HandCategory, number, number, number, number, number];

const CARDS_PER_SUIT = 13;
const DECK_SIZE = 52;
const HAND_SIZE = 5;

function makeRank(category: HandCategory, ...tieBreakers: number[]): HandRank {
  const score = [category, ...tieBreakers, 0, 0, 0, 0, 0].slice(0, HAND_SIZE + 1);
  return score as HandRank;
}

export function evaluateFiveCardHand(cardIds: readonly number[]): HandRank {
  if (cardIds.length !== HAND_SIZE) {
    throw new RangeError("a hand must contain exactly five cards");
  }
  if (cardIds.some((cardId) => !Number.isInteger(cardId) || cardId < 0 || cardId >= DECK_SIZE)) {
    throw new RangeError("card IDs must be integers from 0 through 51");
  }
  if (new Set(cardIds).size !== HAND_SIZE) {
    throw new Error("a hand cannot contain duplicate cards");
  }

  const ranks = cardIds.map((cardId) => Math.floor(cardId / 4) + 2);
  const descendingRanks = [...ranks].sort((left, right) => right - left);
  const suits = cardIds.map((cardId) => cardId % 4);
  const isFlush = suits.every((suit) => suit === suits[0]);
  const rankCounts = new Map<number, number>();

  for (const rank of ranks) {
    rankCounts.set(rank, (rankCounts.get(rank) ?? 0) + 1);
  }

  const groups = [...rankCounts.entries()].sort(
    ([leftRank, leftCount], [rightRank, rightCount]) =>
      rightCount - leftCount || rightRank - leftRank,
  );
  const uniqueRanks = [...rankCounts.keys()].sort((left, right) => right - left);
  let straightHigh = 0;

  if (uniqueRanks.length === HAND_SIZE) {
    if (uniqueRanks[0] === 14 && uniqueRanks[1] === 5 && uniqueRanks[4] === 2) {
      straightHigh = 5;
    } else if (uniqueRanks[0] - uniqueRanks[HAND_SIZE - 1] === HAND_SIZE - 1) {
      straightHigh = uniqueRanks[0];
    }
  }

  if (isFlush && straightHigh > 0) {
    return makeRank(HandCategory.StraightFlush, straightHigh);
  }
  if (groups[0][1] === 4) {
    return makeRank(HandCategory.FourOfAKind, groups[0][0], groups[1][0]);
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return makeRank(HandCategory.FullHouse, groups[0][0], groups[1][0]);
  }
  if (isFlush) {
    return makeRank(HandCategory.Flush, ...descendingRanks);
  }
  if (straightHigh > 0) {
    return makeRank(HandCategory.Straight, straightHigh);
  }
  if (groups[0][1] === 3) {
    const kickers = descendingRanks.filter((rank) => rank !== groups[0][0]);
    return makeRank(HandCategory.ThreeOfAKind, groups[0][0], ...kickers);
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    const highPair = Math.max(groups[0][0], groups[1][0]);
    const lowPair = Math.min(groups[0][0], groups[1][0]);
    const kicker = groups[2][0];
    return makeRank(HandCategory.TwoPair, highPair, lowPair, kicker);
  }
  if (groups[0][1] === 2) {
    const kickers = descendingRanks.filter((rank) => rank !== groups[0][0]);
    return makeRank(HandCategory.OnePair, groups[0][0], ...kickers);
  }
  return makeRank(HandCategory.HighCard, ...descendingRanks);
}

export function compareHandRanks(left: HandRank, right: HandRank): -1 | 0 | 1 {
  for (let index = 0; index < left.length; index++) {
    if (left[index] !== right[index]) {
      return left[index] > right[index] ? 1 : -1;
    }
  }
  return 0;
}

export function compareFiveCardHands(left: readonly number[], right: readonly number[]): -1 | 0 | 1 {
  return compareHandRanks(evaluateFiveCardHand(left), evaluateFiveCardHand(right));
}

export function rankFromCardId(cardId: number): number {
  if (!Number.isInteger(cardId) || cardId < 0 || cardId >= DECK_SIZE) {
    throw new RangeError("card IDs must be integers from 0 through 51");
  }
  return Math.floor(cardId / 4) + 2;
}

export function suitFromCardId(cardId: number): number {
  if (!Number.isInteger(cardId) || cardId < 0 || cardId >= DECK_SIZE) {
    throw new RangeError("card IDs must be integers from 0 through 51");
  }
  return cardId % 4;
}

export function cardIdFromRankAndSuit(rank: number, suit: number): number {
  if (!Number.isInteger(rank) || rank < 2 || rank > 14) {
    throw new RangeError("rank must be an integer from 2 through 14");
  }
  if (!Number.isInteger(suit) || suit < 0 || suit > 3) {
    throw new RangeError("suit must be an integer from 0 through 3");
  }
  return (rank - 2) * 4 + suit;
}
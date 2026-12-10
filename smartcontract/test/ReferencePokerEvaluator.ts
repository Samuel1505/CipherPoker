import { expect } from "chai";
import {
  cardIdFromRankAndSuit,
  compareFiveCardHands,
  evaluateFiveCardHand,
  HandCategory,
  rankFromCardId,
  suitFromCardId,
} from "../src/referencePokerEvaluator";

const card = (rank: number, suit = 0) => cardIdFromRankAndSuit(rank, suit);

describe("ReferencePokerEvaluator", function () {
  it("uses a stable card ID encoding", function () {
    const cardId = card(14, 3);
    expect(rankFromCardId(cardId)).to.equal(14);
    expect(suitFromCardId(cardId)).to.equal(3);
  });

  it("recognizes every five-card hand category", function () {
    const hands = [
      [card(14), card(11, 1), card(8, 2), card(5, 3), card(2, 1)],
      [card(12), card(12, 1), card(9), card(6, 1), card(3, 2)],
      [card(14), card(14, 1), card(5), card(5, 1), card(2, 2)],
      [card(9), card(9, 1), card(9, 2), card(5), card(2, 1)],
      [card(10), card(9, 1), card(8, 2), card(7, 3), card(6)],
      [card(14), card(11), card(8), card(5), card(2)],
      [card(13), card(13, 1), card(13, 2), card(4), card(4, 1)],
      [card(7), card(7, 1), card(7, 2), card(7, 3), card(3)],
      [card(14), card(13), card(12), card(11), card(10)],
    ];
    const expectedCategories = [
      HandCategory.HighCard,
      HandCategory.OnePair,
      HandCategory.TwoPair,
      HandCategory.ThreeOfAKind,
      HandCategory.Straight,
      HandCategory.Flush,
      HandCategory.FullHouse,
      HandCategory.FourOfAKind,
      HandCategory.StraightFlush,
    ];

    hands.forEach((hand, index) => {
      expect(evaluateFiveCardHand(hand)[0]).to.equal(expectedCategories[index]);
    });
  });

  it("handles the ace-low wheel as a five-high straight", function () {
    const wheel = [card(14), card(2, 1), card(3, 2), card(4, 3), card(5)];
    const sixHigh = [card(2), card(3, 1), card(4, 2), card(5, 3), card(6)];

    expect(evaluateFiveCardHand(wheel)).to.deep.equal([HandCategory.Straight, 5, 0, 0, 0, 0]);
    expect(compareFiveCardHands(wheel, sixHigh)).to.equal(-1);
  });

  it("compares category, kickers, and two-pair ranks correctly", function () {
    const strongerPair = [card(13), card(13, 1), card(14), card(9, 2), card(2, 3)];
    const weakerKickerPair = [card(13, 2), card(13, 3), card(14, 1), card(8), card(7, 1)];
    const strongerTwoPair = [card(14), card(14, 1), card(5), card(5, 1), card(2)];
    const weakerTwoPair = [card(14, 2), card(14, 3), card(4), card(4, 1), card(13)];
    const fourOfAKind = [card(2), card(2, 1), card(2, 2), card(2, 3), card(3)];
    const straightFlush = [card(6), card(7), card(8), card(9), card(10)];

    expect(compareFiveCardHands(strongerPair, weakerKickerPair)).to.equal(1);
    expect(compareFiveCardHands(strongerTwoPair, weakerTwoPair)).to.equal(1);
    expect(compareFiveCardHands(straightFlush, fourOfAKind)).to.equal(1);
  });

  it("returns a tie when rank vectors match regardless of suits", function () {
    const first = [card(14), card(12, 1), card(9, 2), card(6, 3), card(2)];
    const second = [card(14, 1), card(12, 2), card(9, 3), card(6), card(2, 1)];

    expect(compareFiveCardHands(first, second)).to.equal(0);
  });

  it("rejects malformed or duplicate card IDs", function () {
    expect(() => evaluateFiveCardHand([card(14), card(13), card(12), card(11)])).to.throw(
      "exactly five cards",
    );
    expect(() => evaluateFiveCardHand([0, 1, 2, 3, 52])).to.throw("integers from 0 through 51");
    expect(() => evaluateFiveCardHand([0, 1, 2, 3, 3])).to.throw("duplicate cards");
    expect(() => cardIdFromRankAndSuit(15, 0)).to.throw("rank must be an integer");
    expect(() => cardIdFromRankAndSuit(2, 4)).to.throw("suit must be an integer");
  });
});
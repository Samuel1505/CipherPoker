// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint64} from "@fhevm/solidity/lib/FHE.sol";

library PokerFHEEvaluator {
    struct Patterns {
        ebool equal01;
        ebool equal12;
        ebool equal23;
        ebool equal34;
        ebool pair;
        ebool twoPair;
        ebool trips;
        ebool straight;
        ebool flush;
        ebool fullHouse;
        ebool fourKind;
        ebool straightFlush;
        ebool pairAt01And23;
        ebool pairAt01And34;
        ebool pairAt12And34;
        ebool tripsAt012;
        ebool tripsAt123;
        ebool tripsAt234;
        ebool fullHouseAt012And34;
        ebool fullHouseAt01And234;
        ebool fourAt0123;
        ebool fourAt1234;
        ebool wheel;
    }

    function evaluate(euint8[5] memory cards) internal returns (euint64) {
        euint8[5] memory ranks;
        euint8[5] memory suits;
        for (uint8 index = 0; index < 5; index++) {
            ranks[index] = FHE.shr(cards[index], 2);
            suits[index] = FHE.and(cards[index], 3);
        }

        ranks = _sortDescending(ranks);
        Patterns memory patterns = _detectPatterns(ranks, suits);
        euint8 category = _category(patterns);
        euint8[5] memory tieBreakers = _tieBreakers(ranks, patterns);

        euint64 score = FHE.asEuint64(category);
        for (uint8 index = 0; index < 5; index++) {
            score = FHE.or(FHE.shl(score, 8), FHE.asEuint64(tieBreakers[index]));
        }
        return score;
    }

    function _sortDescending(euint8[5] memory ranks) private returns (euint8[5] memory) {
        for (uint8 pass = 0; pass < 4; pass++) {
            for (uint8 index = 0; index < 4 - pass; index++) {
                euint8 left = ranks[index];
                euint8 right = ranks[index + 1];
                ebool shouldSwap = FHE.lt(left, right);
                ranks[index] = FHE.select(shouldSwap, right, left);
                ranks[index + 1] = FHE.select(shouldSwap, left, right);
            }
        }
        return ranks;
    }

    function _detectPatterns(euint8[5] memory ranks, euint8[5] memory suits)
        private
        returns (Patterns memory patterns)
    {
        patterns.equal01 = FHE.eq(ranks[0], ranks[1]);
        patterns.equal12 = FHE.eq(ranks[1], ranks[2]);
        patterns.equal23 = FHE.eq(ranks[2], ranks[3]);
        patterns.equal34 = FHE.eq(ranks[3], ranks[4]);

        patterns.pairAt01And23 = FHE.and(patterns.equal01, patterns.equal23);
        patterns.pairAt01And34 = FHE.and(patterns.equal01, patterns.equal34);
        patterns.pairAt12And34 = FHE.and(patterns.equal12, patterns.equal34);
        patterns.twoPair = FHE.or(
            patterns.pairAt01And23,
            FHE.or(patterns.pairAt01And34, patterns.pairAt12And34)
        );

        patterns.tripsAt012 = FHE.and(patterns.equal01, patterns.equal12);
        patterns.tripsAt123 = FHE.and(patterns.equal12, patterns.equal23);
        patterns.tripsAt234 = FHE.and(patterns.equal23, patterns.equal34);
        patterns.trips = FHE.or(
            patterns.tripsAt012,
            FHE.or(patterns.tripsAt123, patterns.tripsAt234)
        );

        patterns.fullHouseAt012And34 = FHE.and(patterns.tripsAt012, patterns.equal34);
        patterns.fullHouseAt01And234 = FHE.and(patterns.equal01, patterns.tripsAt234);
        patterns.fullHouse = FHE.or(patterns.fullHouseAt012And34, patterns.fullHouseAt01And234);

        patterns.fourAt0123 = FHE.and(patterns.tripsAt012, patterns.equal23);
        patterns.fourAt1234 = FHE.and(patterns.equal12, patterns.tripsAt234);
        patterns.fourKind = FHE.or(patterns.fourAt0123, patterns.fourAt1234);
        patterns.pair = FHE.or(
            patterns.equal01,
            FHE.or(patterns.equal12, FHE.or(patterns.equal23, patterns.equal34))
        );

        ebool suitsEqual = FHE.and(
            FHE.eq(suits[0], suits[1]),
            FHE.and(FHE.eq(suits[0], suits[2]), FHE.and(FHE.eq(suits[0], suits[3]), FHE.eq(suits[0], suits[4])))
        );
        ebool ranksDistinct = FHE.and(
            FHE.not(patterns.equal01),
            FHE.and(
                FHE.not(patterns.equal12),
                FHE.and(FHE.not(patterns.equal23), FHE.not(patterns.equal34))
            )
        );
        euint8 rankSpan = FHE.sub(ranks[0], ranks[4]);
        ebool regularStraight = FHE.and(ranksDistinct, FHE.eq(rankSpan, 4));
        patterns.wheel = FHE.and(
            FHE.eq(ranks[0], 12),
            FHE.and(
                FHE.eq(ranks[1], 3),
                FHE.and(FHE.eq(ranks[2], 2), FHE.and(FHE.eq(ranks[3], 1), FHE.eq(ranks[4], 0)))
            )
        );
        patterns.straight = FHE.or(regularStraight, patterns.wheel);
        patterns.flush = suitsEqual;
        patterns.straightFlush = FHE.and(patterns.straight, patterns.flush);
    }

    function _category(Patterns memory patterns) private returns (euint8 category) {
        category = FHE.asEuint8(0);
        category = FHE.select(patterns.pair, FHE.asEuint8(1), category);
        category = FHE.select(patterns.twoPair, FHE.asEuint8(2), category);
        category = FHE.select(patterns.trips, FHE.asEuint8(3), category);
        category = FHE.select(patterns.straight, FHE.asEuint8(4), category);
        category = FHE.select(patterns.flush, FHE.asEuint8(5), category);
        category = FHE.select(patterns.fullHouse, FHE.asEuint8(6), category);
        category = FHE.select(patterns.fourKind, FHE.asEuint8(7), category);
        category = FHE.select(patterns.straightFlush, FHE.asEuint8(8), category);
    }

    function _tieBreakers(euint8[5] memory ranks, Patterns memory patterns)
        private
        returns (euint8[5] memory tieBreakers)
    {
        tieBreakers = _copyRanks(ranks);

        tieBreakers = _selectTieBreakers(patterns.pair, _pairTieBreakers(ranks, patterns), tieBreakers);
        tieBreakers = _selectTieBreakers(patterns.twoPair, _twoPairTieBreakers(ranks, patterns), tieBreakers);
        tieBreakers = _selectTieBreakers(patterns.trips, _tripsTieBreakers(ranks, patterns), tieBreakers);
        tieBreakers = _selectTieBreakers(patterns.straight, _straightTieBreakers(ranks, patterns), tieBreakers);
        tieBreakers = _selectTieBreakers(patterns.flush, _copyRanks(ranks), tieBreakers);
        tieBreakers = _selectTieBreakers(patterns.fullHouse, _fullHouseTieBreakers(ranks, patterns), tieBreakers);
        tieBreakers = _selectTieBreakers(patterns.fourKind, _fourKindTieBreakers(ranks, patterns), tieBreakers);
        tieBreakers = _selectTieBreakers(
            patterns.straightFlush,
            _straightTieBreakers(ranks, patterns),
            tieBreakers
        );
    }

    function _pairTieBreakers(euint8[5] memory ranks, Patterns memory patterns)
        private
        returns (euint8[5] memory score)
    {
        euint8 zero = FHE.asEuint8(0);
        score[0] = FHE.select(
            patterns.equal01,
            ranks[0],
            FHE.select(patterns.equal12, ranks[1], FHE.select(patterns.equal23, ranks[2], ranks[3]))
        );
        score[1] = FHE.select(patterns.equal01, ranks[2], ranks[0]);
        ebool pairAtTop = FHE.or(patterns.equal01, patterns.equal12);
        score[2] = FHE.select(pairAtTop, ranks[3], FHE.select(patterns.equal23, ranks[1], ranks[1]));
        score[3] = FHE.select(patterns.equal34, ranks[2], ranks[4]);
        score[4] = zero;
    }

    function _twoPairTieBreakers(euint8[5] memory ranks, Patterns memory patterns)
        private
        returns (euint8[5] memory score)
    {
        euint8 zero = FHE.asEuint8(0);
        score[0] = FHE.select(patterns.pairAt01And23, ranks[0], FHE.select(patterns.pairAt01And34, ranks[0], ranks[1]));
        score[1] = FHE.select(patterns.pairAt01And23, ranks[2], FHE.select(patterns.pairAt01And34, ranks[3], ranks[3]));
        score[2] = FHE.select(patterns.pairAt01And23, ranks[4], FHE.select(patterns.pairAt01And34, ranks[2], ranks[0]));
        score[3] = zero;
        score[4] = zero;
    }

    function _tripsTieBreakers(euint8[5] memory ranks, Patterns memory patterns)
        private
        returns (euint8[5] memory score)
    {
        euint8 zero = FHE.asEuint8(0);
        score[0] = FHE.select(patterns.tripsAt012, ranks[0], FHE.select(patterns.tripsAt123, ranks[1], ranks[2]));
        score[1] = FHE.select(patterns.tripsAt012, ranks[3], ranks[0]);
        score[2] = FHE.select(patterns.tripsAt234, ranks[1], ranks[4]);
        score[3] = zero;
        score[4] = zero;
    }

    function _straightTieBreakers(euint8[5] memory ranks, Patterns memory patterns)
        private
        returns (euint8[5] memory score)
    {
        score[0] = FHE.select(patterns.wheel, FHE.asEuint8(3), ranks[0]);
        score[1] = FHE.asEuint8(0);
        score[2] = FHE.asEuint8(0);
        score[3] = FHE.asEuint8(0);
        score[4] = FHE.asEuint8(0);
    }

    function _fullHouseTieBreakers(euint8[5] memory ranks, Patterns memory patterns)
        private
        returns (euint8[5] memory score)
    {
        score[0] = FHE.select(patterns.fullHouseAt012And34, ranks[0], ranks[2]);
        score[1] = FHE.select(patterns.fullHouseAt012And34, ranks[3], ranks[0]);
        score[2] = FHE.asEuint8(0);
        score[3] = FHE.asEuint8(0);
        score[4] = FHE.asEuint8(0);
    }

    function _fourKindTieBreakers(euint8[5] memory ranks, Patterns memory patterns)
        private
        returns (euint8[5] memory score)
    {
        score[0] = FHE.select(patterns.fourAt0123, ranks[0], ranks[1]);
        score[1] = FHE.select(patterns.fourAt0123, ranks[4], ranks[0]);
        score[2] = FHE.asEuint8(0);
        score[3] = FHE.asEuint8(0);
        score[4] = FHE.asEuint8(0);
    }

    function _copyRanks(euint8[5] memory ranks) private pure returns (euint8[5] memory copy) {
        for (uint8 index = 0; index < 5; index++) {
            copy[index] = ranks[index];
        }
    }

    function _selectTieBreakers(ebool condition, euint8[5] memory selected, euint8[5] memory fallbackValues)
        private
        returns (euint8[5] memory result)
    {
        for (uint8 index = 0; index < 5; index++) {
            result[index] = FHE.select(condition, selected[index], fallbackValues[index]);
        }
    }
}
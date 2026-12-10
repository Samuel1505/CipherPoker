// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {PokerFHEEvaluator} from "./PokerFHEEvaluator.sol";

contract CipherPokerDealPOC is ZamaEthereumConfig {
    uint8 private constant DECK_SIZE = 52;
    uint8 private constant CARDS_PER_PLAYER = 5;
    uint8 private constant CARDS_TO_DEAL = CARDS_PER_PLAYER * 2;
    uint64 public constant PHASE_TIMEOUT = 15 minutes;

    enum Phase {
        Ready,
        AwaitingValidation,
        RetryRequired,
        Dealt,
        AwaitingShowdown,
        Settled,
        Aborted,
        Dealing
    }

    enum SettlementReason {
        None,
        VerifiedShowdown
    }

    address public immutable playerOne;
    address public immutable playerTwo;
    uint8 public constant dealVersion = 8;
    Phase public phase;
    SettlementReason public settlementReason;
    uint64 public phaseDeadline;
    uint256 public dealAttempt;
    uint8 public drawnCardCount;

    euint8[10] private _pendingCards;
    mapping(address player => euint8[5] cards) private _privateCards;
    mapping(address player => euint64 score) private _encryptedHandScores;
    mapping(address player => bool submitted) public hasEvaluated;
    ebool private _dealValidity;
    euint8 private _pendingSelectedCard;
    euint8 private _encryptedShowdownOutcome;
    address public winner;
    bool public isDraw;

    event DealValidationRequested(uint256 indexed attempt, uint8 indexed drawIndex, ebool encryptedValidity);
    event DealRejected(uint256 indexed attempt);
    event DealTimedOut(uint256 indexed attempt);
    event DealProgress(uint8 drawnCardCount);
    event DealCompleted(uint256 indexed attempt);
    event HandScoreSubmitted(address indexed player, address indexed evaluator);
    event ShowdownRevealRequested(euint8 encryptedOutcome);
    event ShowdownSettled(address indexed winner, bool isDraw);
    event RoundAborted(uint256 indexed attempt);

    modifier onlyPlayer() {
        require(msg.sender == playerOne || msg.sender == playerTwo, "not a player");
        _;
    }

    constructor(address playerOne_, address playerTwo_) {
        require(playerOne_ != address(0), "player one is zero");
        require(playerTwo_ != address(0), "player two is zero");
        require(playerOne_ != playerTwo_, "players must differ");

        playerOne = playerOne_;
        playerTwo = playerTwo_;
    }

    function startDeal() external onlyPlayer {
        require(
            phase == Phase.Ready || phase == Phase.Dealing || phase == Phase.RetryRequired,
            "deal is not ready"
        );
        require(drawnCardCount < CARDS_TO_DEAL, "deal is complete");
        if (phase != Phase.Ready) {
            require(block.timestamp <= phaseDeadline, "phase deadline passed");
        }

        (ebool firstIsValid, euint8 firstCard) = _drawCandidate(drawnCardCount);
        (ebool secondIsValid, euint8 secondCard) = _drawCandidate(drawnCardCount);
        _dealValidity = FHE.or(firstIsValid, secondIsValid);
        _pendingSelectedCard = FHE.select(firstIsValid, firstCard, secondCard);
        FHE.allowThis(_dealValidity);
        FHE.allowThis(_pendingSelectedCard);
        FHE.makePubliclyDecryptable(_dealValidity);
        dealAttempt++;
        phase = Phase.AwaitingValidation;
        phaseDeadline = uint64(block.timestamp + PHASE_TIMEOUT);
        emit DealValidationRequested(dealAttempt, drawnCardCount, _dealValidity);
    }

    function _drawCandidate(uint8 drawNumber) private returns (ebool isValid, euint8 card) {
        euint8 randomValue = FHE.randEuint8();
        ebool isInRange = FHE.lt(randomValue, 208);
        card = FHE.rem(randomValue, DECK_SIZE);
        ebool isUnique = FHE.asEbool(true);

        for (uint8 previousCard = 0; previousCard < drawNumber; previousCard++) {
            isUnique = FHE.and(isUnique, FHE.ne(card, _pendingCards[previousCard]));
        }

        isValid = FHE.and(isInRange, isUnique);
    }

    function getEncryptedDealValidity() external view returns (ebool) {
        require(phase == Phase.AwaitingValidation, "no deal validation pending");
        return _dealValidity;
    }

    function finalizeDeal(bytes calldata abiEncodedValidity, bytes calldata decryptionProof) external {
        require(phase == Phase.AwaitingValidation, "no deal validation pending");
        require(block.timestamp <= phaseDeadline, "phase deadline passed");

        bytes32[] memory handles = new bytes32[](1);
        handles[0] = FHE.toBytes32(_dealValidity);
        FHE.checkSignatures(handles, abiEncodedValidity, decryptionProof);

        bool allDrawsValid = abi.decode(abiEncodedValidity, (bool));
        if (!allDrawsValid) {
            phase = Phase.RetryRequired;
            phaseDeadline = uint64(block.timestamp + PHASE_TIMEOUT);
            emit DealRejected(dealAttempt);
            return;
        }

        _pendingCards[drawnCardCount] = _pendingSelectedCard;
        FHE.allowThis(_pendingCards[drawnCardCount]);
        drawnCardCount++;

        if (drawnCardCount < CARDS_TO_DEAL) {
            phase = Phase.Dealing;
            phaseDeadline = uint64(block.timestamp + PHASE_TIMEOUT);
            emit DealProgress(drawnCardCount);
            return;
        }

        for (uint8 card = 0; card < CARDS_PER_PLAYER; card++) {
            _privateCards[playerOne][card] = _pendingCards[card];
            _privateCards[playerTwo][card] = _pendingCards[card + CARDS_PER_PLAYER];

            FHE.allowThis(_privateCards[playerOne][card]);
            FHE.allow(_privateCards[playerOne][card], playerOne);
            FHE.allowThis(_privateCards[playerTwo][card]);
            FHE.allow(_privateCards[playerTwo][card], playerTwo);
        }

        phase = Phase.Dealt;
        phaseDeadline = uint64(block.timestamp + PHASE_TIMEOUT);
        emit DealCompleted(dealAttempt);
    }

    function getMyPrivateCard(uint8 cardIndex) external view returns (euint8) {
        require(msg.sender == playerOne || msg.sender == playerTwo, "not a player");
        require(
            phase == Phase.Dealt || phase == Phase.AwaitingShowdown || phase == Phase.Settled,
            "cards are not available"
        );
        require(cardIndex < CARDS_PER_PLAYER, "card index out of bounds");
        return _privateCards[msg.sender][cardIndex];
    }

    function evaluateHand(address handOwner) external onlyPlayer {
        require(phase == Phase.Dealt, "deal is not complete");
        require(block.timestamp <= phaseDeadline, "phase deadline passed");
        require(handOwner == playerOne || handOwner == playerTwo, "unknown player");
        require(!hasEvaluated[handOwner], "hand already evaluated");

        euint8[5] memory hand;
        for (uint8 card = 0; card < CARDS_PER_PLAYER; card++) {
            hand[card] = _privateCards[handOwner][card];
        }

        euint64 encryptedScore = PokerFHEEvaluator.evaluate(hand);
        _encryptedHandScores[handOwner] = encryptedScore;
        hasEvaluated[handOwner] = true;
        FHE.allowThis(encryptedScore);
        FHE.allow(encryptedScore, handOwner);
        emit HandScoreSubmitted(handOwner, msg.sender);

        if (hasEvaluated[playerOne] && hasEvaluated[playerTwo]) {
            euint64 playerOneScore = _encryptedHandScores[playerOne];
            euint64 playerTwoScore = _encryptedHandScores[playerTwo];
            ebool playerOneWins = FHE.gt(playerOneScore, playerTwoScore);
            ebool scoresAreEqual = FHE.eq(playerOneScore, playerTwoScore);
            _encryptedShowdownOutcome = FHE.select(
                playerOneWins,
                FHE.asEuint8(1),
                FHE.select(scoresAreEqual, FHE.asEuint8(0), FHE.asEuint8(2))
            );
            FHE.allowThis(_encryptedShowdownOutcome);
            FHE.makePubliclyDecryptable(_encryptedShowdownOutcome);
            phase = Phase.AwaitingShowdown;
            phaseDeadline = uint64(block.timestamp + PHASE_TIMEOUT);
            emit ShowdownRevealRequested(_encryptedShowdownOutcome);
        } else {
            phaseDeadline = uint64(block.timestamp + PHASE_TIMEOUT);
        }
    }

    function getMyEncryptedHandScore() external view returns (euint64) {
        require(msg.sender == playerOne || msg.sender == playerTwo, "not a player");
        require(hasEvaluated[msg.sender], "hand is not evaluated");
        return _encryptedHandScores[msg.sender];
    }

    function getEncryptedShowdownOutcome() external view returns (euint8) {
        require(phase == Phase.AwaitingShowdown, "showdown is not ready");
        return _encryptedShowdownOutcome;
    }

    function finalizeShowdown(bytes calldata abiEncodedOutcome, bytes calldata decryptionProof) external {
        require(phase == Phase.AwaitingShowdown, "showdown is not awaiting reveal");
        require(block.timestamp <= phaseDeadline, "phase deadline passed");

        bytes32[] memory handles = new bytes32[](1);
        handles[0] = FHE.toBytes32(_encryptedShowdownOutcome);
        FHE.checkSignatures(handles, abiEncodedOutcome, decryptionProof);

        uint8 outcome = abi.decode(abiEncodedOutcome, (uint8));
        require(outcome <= 2, "invalid showdown outcome");
        isDraw = outcome == 0;
        if (outcome == 1) {
            winner = playerOne;
        } else if (outcome == 2) {
            winner = playerTwo;
        }

        phase = Phase.Settled;
        settlementReason = SettlementReason.VerifiedShowdown;
        phaseDeadline = 0;
        emit ShowdownSettled(winner, isDraw);
    }

    function expirePhase() external {
        require(
            phase == Phase.AwaitingValidation || phase == Phase.RetryRequired || phase == Phase.Dealing ||
                phase == Phase.Dealt || phase == Phase.AwaitingShowdown,
            "phase cannot expire"
        );
        require(block.timestamp > phaseDeadline, "phase has not expired");

        if (phase == Phase.AwaitingValidation) {
            // Give the players one more window to retry; if nobody does, RetryRequired aborts below.
            phase = Phase.RetryRequired;
            phaseDeadline = uint64(block.timestamp + PHASE_TIMEOUT);
            emit DealTimedOut(dealAttempt);
            return;
        }

        phase = Phase.Aborted;
        phaseDeadline = 0;
        emit RoundAborted(dealAttempt);
    }
}

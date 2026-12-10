// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, euint64, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {PokerFHEEvaluator} from "./PokerFHEEvaluator.sol";

contract CipherPokerEvaluatorPOC is ZamaEthereumConfig {
    enum Phase {
        Ready,
        AwaitingValidation,
        Rejected,
        Evaluated
    }

    address public immutable player;
    Phase public phase;

    euint64 private _encryptedScore;
    ebool private _encryptedHandValidity;

    event HandValidationRequested(ebool encryptedValidity);

    constructor(address player_) {
        require(player_ != address(0), "player is zero");
        player = player_;
    }

    function submitHand(externalEuint8[5] calldata encryptedCards, bytes calldata inputProof) external {
        require(msg.sender == player, "not the player");
        require(phase == Phase.Ready, "hand already submitted");

        euint8[5] memory cards;
        ebool isValid = FHE.asEbool(true);
        for (uint8 index = 0; index < 5; index++) {
            cards[index] = FHE.fromExternal(encryptedCards[index], inputProof);
            FHE.allowThis(cards[index]);
            isValid = FHE.and(isValid, FHE.lt(cards[index], 52));
            for (uint8 previous = 0; previous < index; previous++) {
                isValid = FHE.and(isValid, FHE.ne(cards[index], cards[previous]));
            }
        }

        _encryptedScore = PokerFHEEvaluator.evaluate(cards);
        FHE.allowThis(_encryptedScore);

        _encryptedHandValidity = isValid;
        FHE.allowThis(_encryptedHandValidity);
        FHE.makePubliclyDecryptable(_encryptedHandValidity);
        phase = Phase.AwaitingValidation;
        emit HandValidationRequested(_encryptedHandValidity);
    }

    function getEncryptedHandValidity() external view returns (ebool) {
        require(phase == Phase.AwaitingValidation, "no hand validation pending");
        return _encryptedHandValidity;
    }

    function finalizeHand(bytes calldata abiEncodedValidity, bytes calldata decryptionProof) external {
        require(phase == Phase.AwaitingValidation, "no hand validation pending");

        bytes32[] memory handles = new bytes32[](1);
        handles[0] = FHE.toBytes32(_encryptedHandValidity);
        FHE.checkSignatures(handles, abiEncodedValidity, decryptionProof);

        bool isValid = abi.decode(abiEncodedValidity, (bool));
        if (!isValid) {
            phase = Phase.Rejected;
            return;
        }

        FHE.allow(_encryptedScore, player);
        phase = Phase.Evaluated;
    }

    function getMyEncryptedScore() external view returns (euint64) {
        require(msg.sender == player, "not the player");
        require(phase == Phase.Evaluated, "score is not available");
        return _encryptedScore;
    }
}
// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.24;

import {FHE, ebool, euint8, externalEuint8} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaEthereumConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

contract CipherPokerFHEPOC is ZamaEthereumConfig {
    enum Phase {
        WaitingForSubmissions,
        AwaitingReveal,
        Settled
    }

    address public immutable playerOne;
    address public immutable playerTwo;
    mapping(address player => euint8 value) private _privateValues;
    mapping(address player => bool submitted) public hasSubmitted;

    Phase public phase;
    euint8 private _encryptedOutcome;
    address public winner;
    bool public isDraw;

    event PrivateValueSubmitted(address indexed player);
    event WinnerRevealAvailable(euint8 encryptedOutcome);
    event RoundSettled(address indexed winner, bool isDraw);

    constructor(address playerOne_, address playerTwo_) {
        require(playerOne_ != address(0), "player one is zero");
        require(playerTwo_ != address(0), "player two is zero");
        require(playerOne_ != playerTwo_, "players must differ");

        playerOne = playerOne_;
        playerTwo = playerTwo_;
        phase = Phase.WaitingForSubmissions;
    }

    function submitPrivateValue(externalEuint8 encryptedValue, bytes calldata inputProof) external {
        require(phase == Phase.WaitingForSubmissions, "submissions are closed");
        require(msg.sender == playerOne || msg.sender == playerTwo, "not a player");
        require(!hasSubmitted[msg.sender], "already submitted");

        euint8 privateValue = FHE.fromExternal(encryptedValue, inputProof);
        _privateValues[msg.sender] = privateValue;
        hasSubmitted[msg.sender] = true;

        FHE.allowThis(privateValue);
        FHE.allow(privateValue, msg.sender);
        emit PrivateValueSubmitted(msg.sender);

        if (hasSubmitted[playerOne] && hasSubmitted[playerTwo]) {
            ebool playerOneWins = FHE.gt(_privateValues[playerOne], _privateValues[playerTwo]);
            ebool playerTwoWins = FHE.lt(_privateValues[playerOne], _privateValues[playerTwo]);
            _encryptedOutcome = FHE.select(
                playerOneWins,
                FHE.asEuint8(1),
                FHE.select(playerTwoWins, FHE.asEuint8(2), FHE.asEuint8(0))
            );
            FHE.allowThis(_encryptedOutcome);
            FHE.makePubliclyDecryptable(_encryptedOutcome);
            phase = Phase.AwaitingReveal;
            emit WinnerRevealAvailable(_encryptedOutcome);
        }
    }

    function getOwnPrivateValue() external view returns (euint8) {
        require(msg.sender == playerOne || msg.sender == playerTwo, "not a player");
        require(hasSubmitted[msg.sender], "no value submitted");
        return _privateValues[msg.sender];
    }

    function getEncryptedOutcome() external view returns (euint8) {
        require(phase != Phase.WaitingForSubmissions, "comparison is not ready");
        return _encryptedOutcome;
    }

    function finalizeWinner(bytes calldata abiEncodedClearResult, bytes calldata decryptionProof) external {
        require(phase == Phase.AwaitingReveal, "round is not awaiting reveal");

        bytes32[] memory handles = new bytes32[](1);
        handles[0] = FHE.toBytes32(_encryptedOutcome);
        FHE.checkSignatures(handles, abiEncodedClearResult, decryptionProof);

        uint8 outcome = abi.decode(abiEncodedClearResult, (uint8));
        require(outcome <= 2, "invalid outcome");
        isDraw = outcome == 0;
        if (outcome == 1) {
            winner = playerOne;
        } else if (outcome == 2) {
            winner = playerTwo;
        }
        phase = Phase.Settled;
        emit RoundSettled(winner, isDraw);
    }
}
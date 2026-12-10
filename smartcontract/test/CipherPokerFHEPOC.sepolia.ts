import { strict as assert } from "node:assert";
import { FhevmType } from "@fhevm/hardhat-plugin";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";

describe("Sepolia:CipherPokerFHEPOC", function () {
  it("runs a two-wallet encrypted round and verifies the public result", async function () {
    this.timeout(300_000);

    if (fhevm.isMock) {
      this.skip();
    }

    const signers = await ethers.getSigners();
    assert.ok(signers.length >= 2, "configure two distinct Sepolia private keys");
    const [playerOne, playerTwo] = signers;
    assert.notEqual(playerOne.address, playerTwo.address, "the player wallets must differ");

    const factory = await ethers.getContractFactory("CipherPokerFHEPOC", playerOne);
    const contract = await factory.deploy(playerOne.address, playerTwo.address);
    await contract.waitForDeployment();
    const contractAddress = await contract.getAddress();

    const playerOneInput = await fhevm
      .createEncryptedInput(contractAddress, playerOne.address)
      .add8(41)
      .encrypt();
    const playerOneTx = await contract
      .connect(playerOne)
      .getFunction("submitPrivateValue")
      .send(playerOneInput.handles[0], playerOneInput.inputProof);
    await playerOneTx.wait();

    const playerOneHandle = await contract
      .connect(playerOne)
      .getFunction("getOwnPrivateValue")
      .staticCall();
    expect(
      await fhevm.userDecryptEuint(
        FhevmType.euint8,
        playerOneHandle,
        contractAddress,
        playerOne,
      ),
    ).to.equal(41);
    await assert.rejects(
      fhevm.userDecryptEuint(
        FhevmType.euint8,
        playerOneHandle,
        contractAddress,
        playerTwo,
      ),
    );

    const playerTwoInput = await fhevm
      .createEncryptedInput(contractAddress, playerTwo.address)
      .add8(9)
      .encrypt();
    const playerTwoTx = await contract
      .connect(playerTwo)
      .getFunction("submitPrivateValue")
      .send(playerTwoInput.handles[0], playerTwoInput.inputProof);
    await playerTwoTx.wait();

    const outcomeHandle = await contract.getFunction("getEncryptedOutcome").staticCall();
    const decryption = await fhevm.publicDecrypt([outcomeHandle]);
    expect(decryption.clearValues[outcomeHandle]).to.equal(1n);

    const finalizeTx = await contract
      .connect(playerTwo)
      .getFunction("finalizeWinner")
      .send(decryption.abiEncodedClearValues, decryption.decryptionProof);
    await finalizeTx.wait();

    expect(await contract.getFunction("winner").staticCall()).to.equal(playerOne.address);
    expect(await contract.getFunction("isDraw").staticCall()).to.equal(false);
    expect(await contract.getFunction("phase").staticCall()).to.equal(2n);
  });
});
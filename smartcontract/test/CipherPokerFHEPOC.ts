import { strict as assert } from "node:assert";
import { FhevmType } from "@fhevm/hardhat-plugin";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";

async function deployFixture() {
  const [deployer, playerOne, playerTwo, outsider] = await ethers.getSigners();
  const factory = await ethers.getContractFactory("CipherPokerFHEPOC", deployer);
  const contract = await factory.deploy(playerOne.address, playerTwo.address);
  await contract.waitForDeployment();

  return {
    contract,
    contractAddress: await contract.getAddress(),
    playerOne,
    playerTwo,
    outsider,
  };
}

async function submitValue(
  contract: Awaited<ReturnType<typeof deployFixture>>["contract"],
  contractAddress: string,
  player: Awaited<ReturnType<typeof ethers.getSigners>>[number],
  value: number,
) {
  const encrypted = await fhevm
    .createEncryptedInput(contractAddress, player.address)
    .add8(value)
    .encrypt();

  await contract
    .connect(player)
    .getFunction("submitPrivateValue")
    .send(encrypted.handles[0], encrypted.inputProof);
}

describe("CipherPokerFHEPOC", function () {
  before(function () {
    if (!fhevm.isMock) {
      this.skip();
    }
  });

  it("keeps submitted values player-only and verifies the encrypted comparison reveal", async function () {
    const { contract, contractAddress, playerOne, playerTwo } = await deployFixture();

    await submitValue(contract, contractAddress, playerOne, 41);
    const playerOneHandle = await contract
      .connect(playerOne)
      .getFunction("getOwnPrivateValue")
      .staticCall();

    expect(
      await fhevm.userDecryptEuint(FhevmType.euint8, playerOneHandle, contractAddress, playerOne),
    ).to.equal(41);
    await assert.rejects(
      fhevm.userDecryptEuint(FhevmType.euint8, playerOneHandle, contractAddress, playerTwo),
    );

    await submitValue(contract, contractAddress, playerTwo, 9);
    const comparisonHandle = await contract.getFunction("getEncryptedOutcome").staticCall();
    const decryption = await fhevm.publicDecrypt([comparisonHandle]);

    expect(decryption.clearValues[comparisonHandle]).to.equal(1n);
    await contract
      .getFunction("finalizeWinner")
      .send(decryption.abiEncodedClearValues, decryption.decryptionProof);

    expect(await contract.getFunction("winner").staticCall()).to.equal(playerOne.address);
    expect(await contract.getFunction("isDraw").staticCall()).to.equal(false);
    expect(await contract.getFunction("phase").staticCall()).to.equal(2n);
  });

  it("rejects non-players and repeat submissions", async function () {
    const { contract, contractAddress, playerOne, outsider } = await deployFixture();
    const encrypted = await fhevm
      .createEncryptedInput(contractAddress, outsider.address)
      .add8(3)
      .encrypt();

    await expect(
      contract
        .connect(outsider)
        .getFunction("submitPrivateValue")
        .send(encrypted.handles[0], encrypted.inputProof),
    ).to.be.revertedWith("not a player");

    await submitValue(contract, contractAddress, playerOne, 12);
    const repeated = await fhevm
      .createEncryptedInput(contractAddress, playerOne.address)
      .add8(13)
      .encrypt();

    await expect(
      contract
        .connect(playerOne)
        .getFunction("submitPrivateValue")
        .send(repeated.handles[0], repeated.inputProof),
    ).to.be.revertedWith("already submitted");
  });

  it("rejects a forged public result", async function () {
    const { contract, contractAddress, playerOne, playerTwo } = await deployFixture();
    await submitValue(contract, contractAddress, playerOne, 4);
    await submitValue(contract, contractAddress, playerTwo, 22);

    const comparisonHandle = await contract.getFunction("getEncryptedOutcome").staticCall();
    const decryption = await fhevm.publicDecrypt([comparisonHandle]);
    const forgedClearResult = ethers.AbiCoder.defaultAbiCoder().encode(["uint8"], [1]);

    await expect(
      contract
        .getFunction("finalizeWinner")
        .send(forgedClearResult, decryption.decryptionProof),
    ).to.be.reverted;
  });

  it("records a tie without assigning a winner", async function () {
    const { contract, contractAddress, playerOne, playerTwo } = await deployFixture();
    await submitValue(contract, contractAddress, playerOne, 17);
    await submitValue(contract, contractAddress, playerTwo, 17);

    const outcomeHandle = await contract.getFunction("getEncryptedOutcome").staticCall();
    const decryption = await fhevm.publicDecrypt([outcomeHandle]);
    expect(decryption.clearValues[outcomeHandle]).to.equal(0n);

    await contract
      .getFunction("finalizeWinner")
      .send(decryption.abiEncodedClearValues, decryption.decryptionProof);

    expect(await contract.getFunction("winner").staticCall()).to.equal(ethers.ZeroAddress);
    expect(await contract.getFunction("isDraw").staticCall()).to.equal(true);
  });
});
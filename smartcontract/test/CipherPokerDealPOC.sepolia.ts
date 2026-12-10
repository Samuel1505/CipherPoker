import { strict as assert } from "node:assert";
import { FhevmType } from "@fhevm/hardhat-plugin";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { compareFiveCardHands, evaluateFiveCardHand } from "../src/referencePokerEvaluator";

describe("Sepolia:CipherPokerDealPOC", function () {
  it("deals ten unique private cards to two Sepolia wallets", async function () {
    this.timeout(600_000);

    if (fhevm.isMock) {
      this.skip();
    }

    const signers = await ethers.getSigners();
    assert.ok(signers.length >= 2, "configure two distinct Sepolia private keys");
    const [playerOne, playerTwo] = signers;
    assert.notEqual(playerOne.address, playerTwo.address, "the player wallets must differ");

    const factory = await ethers.getContractFactory("CipherPokerDealPOC", playerOne);
    const configuredAddress = process.env.SEPOLIA_DEAL_POC_ADDRESS;
    let contract;

    if (configuredAddress) {
      assert.ok(ethers.isAddress(configuredAddress), "configured deal contract address is invalid");
      assert.notEqual(await ethers.provider.getCode(configuredAddress), "0x", "no contract at configured address");
      contract = factory.attach(configuredAddress);
    } else {
      contract = await factory.deploy(playerOne.address, playerTwo.address);
      await contract.waitForDeployment();
      const deploymentTx = contract.deploymentTransaction();
      assert.ok(deploymentTx, "deployment transaction should be available");
      await deploymentTx.wait(2);
    }

    const contractAddress = await contract.getAddress();
    expect(await contract.getFunction("dealVersion").staticCall()).to.equal(7n);
    expect(await contract.getFunction("playerOne").staticCall()).to.equal(playerOne.address);
    expect(await contract.getFunction("playerTwo").staticCall()).to.equal(playerTwo.address);
    const phase = Number(await contract.getFunction("phase").staticCall());
    const drawnCardCount = Number(await contract.getFunction("drawnCardCount").staticCall());
    assert.ok(
      phase === 0 || phase === 2 || (phase === 3 && drawnCardCount === 10),
      "deal contract already used; deploy a fresh proof instance",
    );

    let attempts = 0;
    while (Number(await contract.getFunction("drawnCardCount").staticCall()) < 10 && attempts < 200) {
      const startTx = await contract.connect(playerOne).getFunction("startDeal").send();
      await startTx.wait();

      const validityHandle = await contract.getFunction("getEncryptedDealValidity").staticCall();
      const decryption = await fhevm.publicDecrypt([validityHandle]);
      const finalizeTx = await contract
        .connect(playerOne)
        .getFunction("finalizeDeal")
        .send(decryption.abiEncodedClearValues, decryption.decryptionProof);
      await finalizeTx.wait();

      attempts++;
    }

    expect(await contract.getFunction("drawnCardCount").staticCall()).to.equal(10n);

    const clearCards: number[] = [];
    const playerOneCards: number[] = [];
    const playerTwoCards: number[] = [];
    for (let cardIndex = 0; cardIndex < 5; cardIndex++) {
      const playerOneHandle = await contract
        .connect(playerOne)
        .getFunction("getMyPrivateCard")
        .staticCall(cardIndex);
      const playerTwoHandle = await contract
        .connect(playerTwo)
        .getFunction("getMyPrivateCard")
        .staticCall(cardIndex);

      const playerOneCard = Number(
        await fhevm.userDecryptEuint(
          FhevmType.euint8,
          playerOneHandle,
          contractAddress,
          playerOne,
        ),
      );
      const playerTwoCard = Number(
        await fhevm.userDecryptEuint(
          FhevmType.euint8,
          playerTwoHandle,
          contractAddress,
          playerTwo,
        ),
      );
      playerOneCards.push(playerOneCard);
      playerTwoCards.push(playerTwoCard);
      clearCards.push(playerOneCard, playerTwoCard);
      await assert.rejects(
        fhevm.userDecryptEuint(FhevmType.euint8, playerOneHandle, contractAddress, playerTwo),
      );
    }

    expect(clearCards.every((card) => card >= 0 && card < 52)).to.equal(true);
    expect(new Set(clearCards).size).to.equal(10);

    const expectedComparison = compareFiveCardHands(playerOneCards, playerTwoCards);
    const expectedOutcome = expectedComparison > 0 ? 1 : expectedComparison < 0 ? 2 : 0;

    const playerOneEvaluationTx = await contract
      .connect(playerOne)
      .getFunction("evaluateHand")
      .send(playerOne.address);
    await playerOneEvaluationTx.wait();
    const playerOneScoreHandle = await contract
      .connect(playerOne)
      .getFunction("getMyEncryptedHandScore")
      .staticCall();
    const playerOneScore = await fhevm.userDecryptEuint(
      FhevmType.euint64,
      playerOneScoreHandle,
      contractAddress,
      playerOne,
    );
    expect(playerOneScore).to.equal(encodeExpectedScore(playerOneCards));

    const playerTwoEvaluationTx = await contract
      .connect(playerOne)
      .getFunction("evaluateHand")
      .send(playerTwo.address);
    await playerTwoEvaluationTx.wait();
    const outcomeHandle = await contract.getFunction("getEncryptedShowdownOutcome").staticCall();
    const outcomeDecryption = await fhevm.publicDecrypt([outcomeHandle]);
    expect(outcomeDecryption.clearValues[outcomeHandle]).to.equal(BigInt(expectedOutcome));

    const settleTx = await contract
      .connect(playerTwo)
      .getFunction("finalizeShowdown")
      .send(outcomeDecryption.abiEncodedClearValues, outcomeDecryption.decryptionProof);
    await settleTx.wait();

    const expectedWinner =
      expectedOutcome === 1
        ? playerOne.address
        : expectedOutcome === 2
          ? playerTwo.address
          : ethers.ZeroAddress;
    expect(await contract.getFunction("winner").staticCall()).to.equal(expectedWinner);
    expect(await contract.getFunction("isDraw").staticCall()).to.equal(expectedOutcome === 0);
    console.log(
      JSON.stringify({
        dealAddress: contractAddress,
        dealVersion: (
          await contract.getFunction("dealVersion").staticCall()
        ).toString(),
      }),
    );
  });
});

function encodeExpectedScore(cards: number[]): bigint {
  const [category, ...tieBreakers] = evaluateFiveCardHand(cards);
  return tieBreakers.reduce(
    (score, rank) => (score << 8n) | BigInt(rank === 0 ? 0 : rank - 2),
    BigInt(category),
  );
}
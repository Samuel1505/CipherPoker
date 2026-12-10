import { strict as assert } from "node:assert";
import { FhevmType } from "@fhevm/hardhat-plugin";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import { compareFiveCardHands, evaluateFiveCardHand } from "../src/referencePokerEvaluator";

type TestSigner = Awaited<ReturnType<typeof ethers.getSigners>>[number];

const cardIdFromRankAndSuit = (rank: number, suit = 0) => (rank - 2) * 4 + suit;

async function deployDealFixture() {
  const [, playerOne, playerTwo] = await ethers.getSigners();
  const factory = await ethers.getContractFactory("CipherPokerDealPOC");
  const contract = await factory.deploy(playerOne.address, playerTwo.address);
  await contract.waitForDeployment();

  return {
    contract,
    contractAddress: await contract.getAddress(),
    playerOne,
    playerTwo,
  };
}

type DealContract = Awaited<ReturnType<typeof deployDealFixture>>["contract"];

async function submitDealAttempt(contract: DealContract, playerOne: TestSigner): Promise<boolean> {
  const drawnCardCountBefore = Number(await contract.getFunction("drawnCardCount").staticCall());
  await contract.connect(playerOne).getFunction("startDeal").send();
  const validityHandle = await contract.getFunction("getEncryptedDealValidity").staticCall();
  const decryption = await fhevm.publicDecrypt([validityHandle]);
  await contract
    .getFunction("finalizeDeal")
    .send(decryption.abiEncodedClearValues, decryption.decryptionProof);
  const drawnCardCountAfter = Number(await contract.getFunction("drawnCardCount").staticCall());
  return drawnCardCountAfter > drawnCardCountBefore;
}

async function generateValidDeal(contract: DealContract, playerOne: TestSigner): Promise<void> {
  let attempts = 0;
  while (Number(await contract.getFunction("drawnCardCount").staticCall()) < 10 && attempts < 200) {
    await submitDealAttempt(contract, playerOne);
    attempts++;
  }
  expect(await contract.getFunction("drawnCardCount").staticCall()).to.equal(10n);
}

async function expireCurrentPhase(contract: DealContract): Promise<void> {
  const timeout = Number(await contract.getFunction("PHASE_TIMEOUT").staticCall());
  await ethers.provider.send("evm_increaseTime", [timeout + 1]);
  await ethers.provider.send("evm_mine", []);
  await contract.getFunction("expirePhase").send();
}

function encodeExpectedScore(cards: number[]): bigint {
  const [category, ...tieBreakers] = evaluateFiveCardHand(cards);
  return tieBreakers.reduce(
    (score, rank) => (score << 8n) | BigInt(rank === 0 ? 0 : rank - 2),
    BigInt(category),
  );
}

describe("CipherPokerDealPOC", function () {
  before(function () {
    if (!fhevm.isMock) {
      this.skip();
    }
  });

  it("deals unique private cards, scores complete hands, and reveals only the verified outcome", async function () {
    this.timeout(60_000);

    const { contract, contractAddress, playerOne, playerTwo } = await deployDealFixture();
    await generateValidDeal(contract, playerOne);
    expect(await contract.getFunction("phase").staticCall()).to.equal(3n);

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
        await fhevm.userDecryptEuint(FhevmType.euint8, playerOneHandle, contractAddress, playerOne),
      );
      const playerTwoCard = Number(
        await fhevm.userDecryptEuint(FhevmType.euint8, playerTwoHandle, contractAddress, playerTwo),
      );
      playerOneCards.push(playerOneCard);
      playerTwoCards.push(playerTwoCard);
      clearCards.push(playerOneCard, playerTwoCard);

      await assert.rejects(
        fhevm.userDecryptEuint(FhevmType.euint8, playerOneHandle, contractAddress, playerTwo),
      );
    }

    expect(clearCards.every((cardId) => cardId >= 0 && cardId < 52)).to.equal(true);
    expect(new Set(clearCards).size).to.equal(10);

    const expectedComparison = compareFiveCardHands(playerOneCards, playerTwoCards);
    const expectedOutcome = expectedComparison > 0 ? 1 : expectedComparison < 0 ? 2 : 0;
    const expectedPlayerOneScore = encodeExpectedScore(playerOneCards);

    await contract.connect(playerTwo).getFunction("evaluateHand").send(playerOne.address);
    const playerOneScoreHandle = await contract
      .connect(playerOne)
      .getFunction("getMyEncryptedHandScore")
      .staticCall();
    expect(
      await fhevm.userDecryptEuint(
        FhevmType.euint64,
        playerOneScoreHandle,
        contractAddress,
        playerOne,
      ),
    ).to.equal(expectedPlayerOneScore);
    await assert.rejects(
      fhevm.userDecryptEuint(
        FhevmType.euint64,
        playerOneScoreHandle,
        contractAddress,
        playerTwo,
      ),
    );

    await contract.connect(playerTwo).getFunction("evaluateHand").send(playerTwo.address);
    const outcomeHandle = await contract.getFunction("getEncryptedShowdownOutcome").staticCall();
    const decryption = await fhevm.publicDecrypt([outcomeHandle]);
    expect(decryption.clearValues[outcomeHandle]).to.equal(BigInt(expectedOutcome));
    await contract
      .connect(playerTwo)
      .getFunction("finalizeShowdown")
      .send(decryption.abiEncodedClearValues, decryption.decryptionProof);

    const expectedWinner =
      expectedOutcome === 1
        ? playerOne.address
        : expectedOutcome === 2
          ? playerTwo.address
          : ethers.ZeroAddress;
    expect(await contract.getFunction("winner").staticCall()).to.equal(expectedWinner);
    expect(await contract.getFunction("isDraw").staticCall()).to.equal(expectedOutcome === 0);
    expect(await contract.getFunction("phase").staticCall()).to.equal(5n);

    const settledCardHandle = await contract
      .connect(playerOne)
      .getFunction("getMyPrivateCard")
      .staticCall(0);
    expect(
      await fhevm.userDecryptEuint(
        FhevmType.euint8,
        settledCardHandle,
        contractAddress,
        playerOne,
      ),
    ).to.equal(playerOneCards[0]);
    await assert.rejects(
      fhevm.userDecryptEuint(FhevmType.euint8, settledCardHandle, contractAddress, playerTwo),
    );
  });

  it("returns an expired deal-validation phase to retryable state", async function () {
    const { contract, playerOne } = await deployDealFixture();
    await contract.connect(playerOne).getFunction("startDeal").send();

    await expireCurrentPhase(contract);

    expect(await contract.getFunction("phase").staticCall()).to.equal(2n);
    expect(Number(await contract.getFunction("phaseDeadline").staticCall())).to.be.greaterThan(0);
    await contract.connect(playerOne).getFunction("startDeal").send();
    expect(await contract.getFunction("phase").staticCall()).to.equal(1n);
  });

  it("aborts a stalled retry instead of leaving the table stuck forever", async function () {
    const { contract, playerOne } = await deployDealFixture();
    await contract.connect(playerOne).getFunction("startDeal").send();
    await expireCurrentPhase(contract); // AwaitingValidation -> RetryRequired
    expect(await contract.getFunction("phase").staticCall()).to.equal(2n);

    await expect(contract.getFunction("expirePhase").send()).to.be.revertedWith("phase has not expired");

    await expireCurrentPhase(contract); // RetryRequired -> Aborted
    expect(await contract.getFunction("phase").staticCall()).to.equal(6n);
    await expect(contract.connect(playerOne).getFunction("startDeal").send()).to.be.revertedWith(
      "deal is not ready",
    );
  });

  it("rejects a retry after the retry window has passed", async function () {
    const { contract, playerOne } = await deployDealFixture();
    await contract.connect(playerOne).getFunction("startDeal").send();
    await expireCurrentPhase(contract);
    await ethers.provider.send("evm_increaseTime", [
      Number(await contract.getFunction("PHASE_TIMEOUT").staticCall()) + 1,
    ]);
    await ethers.provider.send("evm_mine", []);
    await expect(contract.connect(playerOne).getFunction("startDeal").send()).to.be.revertedWith(
      "phase deadline passed",
    );
  });

  it("does not advance rejected draws and can retry the same card position", async function () {
    this.timeout(60_000);

    let { contract, playerOne } = await deployDealFixture();
    let rejectionFound = false;

    for (let dealAttempt = 0; dealAttempt < 20 && !rejectionFound; dealAttempt++) {
      for (let attempt = 0; attempt < 200; attempt++) {
        const drawnCardCountBefore = Number(
          await contract.getFunction("drawnCardCount").staticCall(),
        );
        if (drawnCardCountBefore === 10) {
          break;
        }

        const accepted = await submitDealAttempt(contract, playerOne);
        if (!accepted) {
          expect(await contract.getFunction("drawnCardCount").staticCall()).to.equal(
            BigInt(drawnCardCountBefore),
          );
          expect(await contract.getFunction("phase").staticCall()).to.equal(2n);
          rejectionFound = true;
          break;
        }
      }

      if (!rejectionFound && dealAttempt < 19) {
        ({ contract, playerOne } = await deployDealFixture());
      }
    }

    expect(rejectionFound).to.equal(true);
    const drawnCardCountBeforeRetry = Number(
      await contract.getFunction("drawnCardCount").staticCall(),
    );
    let retryAccepted = false;
    for (let attempt = 0; attempt < 200 && !retryAccepted; attempt++) {
      retryAccepted = await submitDealAttempt(contract, playerOne);
    }

    expect(retryAccepted).to.equal(true);
    expect(await contract.getFunction("drawnCardCount").staticCall()).to.equal(
      BigInt(drawnCardCountBeforeRetry + 1),
    );
  });

  it("keeps a partial deal private and aborts it when its deadline expires", async function () {
    const { contract, playerOne } = await deployDealFixture();
    let cardAccepted = false;
    for (let attempt = 0; attempt < 200 && !cardAccepted; attempt++) {
      cardAccepted = await submitDealAttempt(contract, playerOne);
    }

    expect(cardAccepted).to.equal(true);
    expect(await contract.getFunction("drawnCardCount").staticCall()).to.equal(1n);
    expect(await contract.getFunction("phase").staticCall()).to.equal(7n);
    await expect(
      contract.connect(playerOne).getFunction("getMyPrivateCard").staticCall(0),
    ).to.be.revertedWith("cards are not available");

    await expireCurrentPhase(contract);

    expect(await contract.getFunction("phase").staticCall()).to.equal(6n);
    expect(await contract.getFunction("winner").staticCall()).to.equal(ethers.ZeroAddress);
    expect(await contract.getFunction("isDraw").staticCall()).to.equal(false);
  });

  it("aborts an incomplete evaluation phase instead of assigning a winner", async function () {
    const { contract, playerOne, playerTwo } = await deployDealFixture();
    await generateValidDeal(contract, playerOne);
    await contract.connect(playerTwo).getFunction("evaluateHand").send(playerOne.address);

    await expireCurrentPhase(contract);

    expect(await contract.getFunction("phase").staticCall()).to.equal(6n);
    expect(await contract.getFunction("winner").staticCall()).to.equal(ethers.ZeroAddress);
    expect(await contract.getFunction("isDraw").staticCall()).to.equal(false);
    await expect(
      contract.connect(playerTwo).getFunction("evaluateHand").send(playerTwo.address),
    ).to.be.revertedWith("deal is not complete");
  });

  it("aborts an expired public reveal without fabricating a result", async function () {
    const { contract, playerOne, playerTwo } = await deployDealFixture();
    await generateValidDeal(contract, playerOne);
    await contract.connect(playerOne).getFunction("evaluateHand").send(playerOne.address);
    await contract.connect(playerTwo).getFunction("evaluateHand").send(playerTwo.address);

    await expireCurrentPhase(contract);

    expect(await contract.getFunction("phase").staticCall()).to.equal(6n);
    expect(await contract.getFunction("winner").staticCall()).to.equal(ethers.ZeroAddress);
    await expect(
      contract.getFunction("finalizeShowdown").send("0x", "0x"),
    ).to.be.revertedWith("showdown is not awaiting reveal");
  });
});

import { strict as assert } from "node:assert";
import { FhevmType } from "@fhevm/hardhat-plugin";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";
import {
  cardIdFromRankAndSuit,
  evaluateFiveCardHand,
  HandCategory,
} from "../src/referencePokerEvaluator";

const card = (rank: number, suit = 0) => cardIdFromRankAndSuit(rank, suit);

const handVectors = [
  { category: HandCategory.HighCard, cards: [card(14), card(11, 1), card(8, 2), card(5, 3), card(2, 1)] },
  { category: HandCategory.OnePair, cards: [card(12), card(12, 1), card(9), card(6, 1), card(3, 2)] },
  { category: HandCategory.TwoPair, cards: [card(14), card(14, 1), card(5), card(5, 1), card(2, 2)] },
  { category: HandCategory.ThreeOfAKind, cards: [card(9), card(9, 1), card(9, 2), card(5), card(2, 1)] },
  { category: HandCategory.Straight, cards: [card(10), card(9, 1), card(8, 2), card(7, 3), card(6)] },
  { category: HandCategory.Flush, cards: [card(14), card(11), card(8), card(5), card(2)] },
  { category: HandCategory.FullHouse, cards: [card(13), card(13, 1), card(13, 2), card(4), card(4, 1)] },
  { category: HandCategory.FourOfAKind, cards: [card(7), card(7, 1), card(7, 2), card(7, 3), card(3)] },
  { category: HandCategory.StraightFlush, cards: [card(14), card(13), card(12), card(11), card(10)] },
  { category: HandCategory.Straight, cards: [card(14), card(2, 1), card(3, 2), card(4, 3), card(5)] },
  { category: HandCategory.OnePair, cards: [card(14), card(13), card(13, 1), card(7), card(2, 2)] },
  { category: HandCategory.OnePair, cards: [card(14), card(13), card(7), card(2), card(2, 1)] },
  { category: HandCategory.TwoPair, cards: [card(14), card(14, 1), card(9), card(5), card(5, 1)] },
  { category: HandCategory.TwoPair, cards: [card(14), card(9), card(9, 1), card(5), card(5, 1)] },
  { category: HandCategory.ThreeOfAKind, cards: [card(14), card(13), card(7), card(7, 1), card(7, 2)] },
  { category: HandCategory.ThreeOfAKind, cards: [card(14), card(9), card(9, 1), card(9, 2), card(2)] },
  { category: HandCategory.FullHouse, cards: [card(14), card(14, 1), card(5), card(5, 1), card(5, 2)] },
  { category: HandCategory.FourOfAKind, cards: [card(14), card(4), card(4, 1), card(4, 2), card(4, 3)] },
];

function encodeExpectedScore(cards: number[]): bigint {
  const [category, ...tieBreakers] = evaluateFiveCardHand(cards);
  return tieBreakers.reduce(
    (score, rank) => (score << 8n) | BigInt(rank === 0 ? 0 : rank - 2),
    BigInt(category),
  );
}

async function submitAndEvaluateHand(cards: number[]) {
  const [, player, outsider] = await ethers.getSigners();
  const factory = await ethers.getContractFactory("CipherPokerEvaluatorPOC");
  const contract = await factory.deploy(player.address);
  await contract.waitForDeployment();
  const contractAddress = await contract.getAddress();

  const encrypted = await fhevm.createEncryptedInput(contractAddress, player.address);
  cards.forEach((cardId) => encrypted.add8(cardId));
  const encryptedInput = await encrypted.encrypt();

  await contract
    .connect(player)
    .getFunction("submitHand")
    .send(encryptedInput.handles, encryptedInput.inputProof);

  const validityHandle = await contract.getFunction("getEncryptedHandValidity").staticCall();
  const validityDecryption = await fhevm.publicDecrypt([validityHandle]);
  expect(validityDecryption.clearValues[validityHandle]).to.equal(true);
  await contract
    .getFunction("finalizeHand")
    .send(validityDecryption.abiEncodedClearValues, validityDecryption.decryptionProof);

  const scoreHandle = await contract
    .connect(player)
    .getFunction("getMyEncryptedScore")
    .staticCall();
  const score = await fhevm.userDecryptEuint(FhevmType.euint64, scoreHandle, contractAddress, player);

  await assert.rejects(
    fhevm.userDecryptEuint(FhevmType.euint64, scoreHandle, contractAddress, outsider),
  );

  return score;
}

describe("CipherPokerEvaluatorPOC", function () {
  before(function () {
    if (!fhevm.isMock) {
      this.skip();
    }
  });

  it("matches the plaintext oracle for every hand category and the ace-low wheel", async function () {
    this.timeout(120_000);

    for (const vector of handVectors) {
      expect(evaluateFiveCardHand(vector.cards)[0]).to.equal(vector.category);
      expect(await submitAndEvaluateHand(vector.cards)).to.equal(encodeExpectedScore(vector.cards));
    }
  });

  it("rejects duplicate or out-of-range encrypted card IDs", async function () {
    const [, player] = await ethers.getSigners();
    const factory = await ethers.getContractFactory("CipherPokerEvaluatorPOC");
    const contract = await factory.deploy(player.address);
    await contract.waitForDeployment();
    const contractAddress = await contract.getAddress();
    const encrypted = await fhevm
      .createEncryptedInput(contractAddress, player.address)
      .add8(52)
      .add8(1)
      .add8(2)
      .add8(3)
      .add8(3)
      .encrypt();

    await contract
      .connect(player)
      .getFunction("submitHand")
      .send(encrypted.handles, encrypted.inputProof);
    const validityHandle = await contract.getFunction("getEncryptedHandValidity").staticCall();
    const validityDecryption = await fhevm.publicDecrypt([validityHandle]);
    expect(validityDecryption.clearValues[validityHandle]).to.equal(false);

    await contract
      .getFunction("finalizeHand")
      .send(validityDecryption.abiEncodedClearValues, validityDecryption.decryptionProof);
    expect(await contract.getFunction("phase").staticCall()).to.equal(2n);
  });
});
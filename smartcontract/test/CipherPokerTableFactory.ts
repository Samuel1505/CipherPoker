import { expect } from "chai";
import { ethers } from "hardhat";

describe("CipherPokerTableFactory", function () {
  it("creates an invited table and deploys a game when the invitee joins", async function () {
    const [, creator, invitee, outsider] = await ethers.getSigners();
    const factory = await ethers.deployContract("CipherPokerTableFactory");
    await factory.waitForDeployment();

    await expect(
      factory.connect(creator).getFunction("createTable").send(creator.address),
    ).to.be.revertedWith("creator cannot invite self");
    await factory.connect(creator).getFunction("createTable").send(invitee.address);
    const tableId = 1n;
    expect((await factory.getFunction("getTable").staticCall(tableId)).state).to.equal(0n);

    await expect(
      factory.connect(outsider).getFunction("joinTable").send(tableId),
    ).to.be.revertedWith("not invited player");
    await expect(
      factory.connect(creator).getFunction("joinTable").send(tableId),
    ).to.be.revertedWith("creator cannot join");

    await factory.connect(invitee).getFunction("joinTable").send(tableId);
    const table = await factory.getFunction("getTable").staticCall(tableId);
    expect(table.state).to.equal(1n);
    expect(table.creator).to.equal(creator.address);
    expect(table.opponent).to.equal(invitee.address);

    const game = await ethers.getContractAt("CipherPokerDealPOC", table.gameAddress);
    expect(await game.getFunction("playerOne").staticCall()).to.equal(creator.address);
    expect(await game.getFunction("playerTwo").staticCall()).to.equal(invitee.address);
    expect(await game.getFunction("dealVersion").staticCall()).to.equal(8n);
  });

  it("allows public joining and creator cancellation", async function () {
    const [, creator, joiner, outsider] = await ethers.getSigners();
    const factory = await ethers.deployContract("CipherPokerTableFactory");
    await factory.waitForDeployment();

    await factory.connect(creator).getFunction("createTable").send(ethers.ZeroAddress);
    await factory.connect(joiner).getFunction("joinTable").send(1n);
    expect((await factory.getFunction("getTable").staticCall(1n)).state).to.equal(1n);

    await factory.connect(creator).getFunction("createTable").send(outsider.address);
    await expect(
      factory.connect(outsider).getFunction("cancelTable").send(2n),
    ).to.be.revertedWith("not table creator");
    await factory.connect(creator).getFunction("cancelTable").send(2n);
    await expect(
      factory.connect(outsider).getFunction("joinTable").send(2n),
    ).to.be.revertedWith("table is not open");
  });

  it("expires an abandoned open table", async function () {
    const [, creator, caller] = await ethers.getSigners();
    const factory = await ethers.deployContract("CipherPokerTableFactory");
    await factory.waitForDeployment();

    await factory.connect(creator).getFunction("createTable").send(ethers.ZeroAddress);
    await expect(factory.connect(caller).getFunction("expireTable").send(1n)).to.be.revertedWith(
      "table has not expired",
    );

    await ethers.provider.send("evm_increaseTime", [24 * 60 * 60 + 1]);
    await ethers.provider.send("evm_mine", []);
    await factory.connect(caller).getFunction("expireTable").send(1n);
    expect((await factory.getFunction("getTable").staticCall(1n)).state).to.equal(3n);
  });
});
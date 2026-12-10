import { strict as assert } from "node:assert";
import { expect } from "chai";
import { ethers, fhevm } from "hardhat";

describe("Sepolia:CipherPokerTableFactory", function () {
  it("creates an invited table, joins from the factory deployer, and deploys a game", async function () {
    this.timeout(300_000);

    if (fhevm.isMock) {
      this.skip();
    }

    const signers = await ethers.getSigners();
    assert.ok(signers.length >= 2, "configure two distinct Sepolia private keys");
    const [factoryDeployer, creator] = signers;
    const invitee = factoryDeployer;
    assert.notEqual(creator.address, invitee.address, "the player wallets must differ");

    const factoryFactory = await ethers.getContractFactory("CipherPokerTableFactory", factoryDeployer);
    const configuredAddress = process.env.SEPOLIA_TABLE_FACTORY_ADDRESS;
    let factory;

    if (configuredAddress) {
      assert.ok(ethers.isAddress(configuredAddress), "configured factory address is invalid");
      assert.notEqual(await ethers.provider.getCode(configuredAddress), "0x", "no contract at configured address");
      factory = factoryFactory.attach(configuredAddress);
    } else {
      factory = await factoryFactory.deploy();
      await factory.waitForDeployment();
      const deployment = factory.deploymentTransaction();
      assert.ok(deployment, "factory deployment transaction was not created");
      await deployment.wait(2);
    }

    const factoryAddress = await factory.getAddress();
    expect(await factory.getFunction("factoryVersion").staticCall()).to.equal(5n);
    const createTx = await factory
      .connect(creator)
      .getFunction("createTable")
      .send(invitee.address);
    await createTx.wait();
    const tableId = (await factory.getFunction("nextTableId").staticCall()) - 1n;

    const joinTx = await factory.connect(invitee).getFunction("joinTable").send(tableId);
    await joinTx.wait();

    const table = await factory.getFunction("getTable").staticCall(tableId);
    expect(table.state).to.equal(1n);
    expect(table.creator).to.equal(creator.address);
    expect(table.opponent).to.equal(invitee.address);

    const game = await ethers.getContractAt("CipherPokerDealPOC", table.gameAddress);
    expect(await game.getFunction("playerOne").staticCall()).to.equal(creator.address);
    expect(await game.getFunction("playerTwo").staticCall()).to.equal(invitee.address);
    expect(await game.getFunction("dealVersion").staticCall()).to.equal(8n);

    console.log(JSON.stringify({factoryAddress, tableId: tableId.toString(), gameAddress: table.gameAddress}));
  });
});
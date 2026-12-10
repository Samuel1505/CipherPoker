import { expect } from "chai";
import { ethers } from "hardhat";

describe("Counter", function () {
  it("increments and emits the increment amount", async function () {
    const counter = await ethers.deployContract("Counter");
    await counter.waitForDeployment();

    await expect(counter.getFunction("inc").send())
      .to.emit(counter, "Increment")
      .withArgs(1n);
    expect(await counter.getFunction("x").staticCall()).to.equal(1n);
  });

  it("rejects zero increments", async function () {
    const counter = await ethers.deployContract("Counter");
    await counter.waitForDeployment();

    await expect(counter.getFunction("incBy").send(0n)).to.be.revertedWith(
      "incBy: increment should be positive",
    );
  });
});

import { ethers } from "hardhat";

async function main() {
  const [deployer] = await ethers.getSigners();
  const factory = await ethers.deployContract("CipherPokerTableFactory", deployer);
  await factory.waitForDeployment();

  const deployment = factory.deploymentTransaction();
  if (!deployment) {
    throw new Error("factory deployment transaction was not created");
  }

  const receipt = await deployment.wait(2);
  const network = await ethers.provider.getNetwork();
  console.log(
    JSON.stringify(
      {
        chainId: network.chainId.toString(),
        factoryAddress: await factory.getAddress(),
        transactionHash: receipt?.hash,
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
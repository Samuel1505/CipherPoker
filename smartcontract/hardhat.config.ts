import "dotenv/config";
import "@fhevm/hardhat-plugin";
import "@nomicfoundation/hardhat-chai-matchers";
import "@nomicfoundation/hardhat-ethers";
import type { HardhatUserConfig } from "hardhat/config";

const sepoliaRpcUrl = process.env.SEPOLIA_RPC_URL;
const sepoliaPrivateKey = process.env.SEPOLIA_PRIVATE_KEY;
const sepoliaPlayerTwoPrivateKey = process.env.SEPOLIA_PLAYER_TWO_PRIVATE_KEY;

const config: HardhatUserConfig = {
  solidity: {
    version: "0.8.27",
    settings: {
      optimizer: {
        enabled: true,
        runs: 800,
      },
      evmVersion: "cancun",
    },
  },
  networks: {
    ...(sepoliaRpcUrl && sepoliaPrivateKey
      ? {
          sepolia: {
            url: sepoliaRpcUrl,
            chainId: 11155111,
            accounts: [
              sepoliaPrivateKey,
              ...(sepoliaPlayerTwoPrivateKey ? [sepoliaPlayerTwoPrivateKey] : []),
            ],
          },
        }
      : {}),
  },
};

export default config;

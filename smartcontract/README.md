# Cipher Poker Contracts

The contract workspace uses Hardhat 2 because the current Zama FHEVM Hardhat plugin requires it.

## Local mock tests

```sh
npm install
npm test
npx tsc --noEmit
```

Local tests use the FHEVM mock runtime. They are useful for contract logic checks but do not validate real encryption or Sepolia behavior.

## Sepolia proof of concepts

1. Copy `.env.example` to `.env`.
2. Set `SEPOLIA_RPC_URL`, `SEPOLIA_PRIVATE_KEY`, and `SEPOLIA_PLAYER_TWO_PRIVATE_KEY` in `.env`. Use two distinct Sepolia wallets and fund them with test ETH. The first wallet deploys, deals, and evaluates; the second submits the verified public reveal. The test checks card decryption from both wallets and owner-only score decryption. The factory integration uses the second wallet to create an invited table and the first wallet to join and deploy the child game.
3. Run the encrypted comparison/reveal test:

```sh
npm run test:sepolia
```

This validates encrypted input, player-only decryption, and verified public result reveal.

To test private dealing:

```sh
npm run test:sepolia:deal
```

The deal test deploys a fresh version-7 contract unless `SEPOLIA_DEAL_POC_ADDRESS` points to a compatible instance in the ready, retryable, or fully-dealt phase. Each instance supports one round; a settled contract cannot be reused for another test. It verifies progressive private unique dealing, owner-only card decryption, encrypted scoring for all standard hand categories, and verified outcome reveal. Fund the first wallet for deployment, dealing, and evaluation transactions, and the second for the verified reveal and ACL checks; the test can take several minutes because FHEVM operations and public decryption are asynchronous.

Local code is deal version 8 / factory version 5 (stalled retries now abort). Deal v8 passed on Sepolia at `0xE8FB42BcA22d16077352D8Ce4a324cf46c07E9a1`; factory v5 is at `0xbEa5ff3943D6BE46A15268b122a29e15eB14b217` and its invited create/join test passed, deploying v8 game `0x32c4bDA86e06A68AeB69b42aFD31eAa2C1670408`. The older factory addresses below are superseded. The verified version-7 deal deployment is `0x6E7CD7D30E7c39D1cbf8202953f356B1ce5ba8a5` (settled). The earlier version-4 deployment is superseded; each game instance supports one round.

Deploy the table factory for a persistent Sepolia lobby:

```sh
npm run deploy:sepolia:factory
```

The command prints the factory address and deployment transaction. Factory version 4 is deployed at `0xEAB72940c8a186fB656CAC759218d9671e8cc687`. Set `SEPOLIA_TABLE_FACTORY_ADDRESS` to reuse it, then verify invited create/join and game deployment with:

```sh
npm run test:sepolia:factory
```

The invited create/join test passed and deployed version-7 child game `0x1Cc7D154fdD24F2EC0DB8C487F37EFC357CbE824`. Factories embed their child-game bytecode, so deploy a new factory whenever the game contract changes; the earlier version-3 factory at `0x601716DaA01B0f590135d07a6C15d6f1AC8b123c` embeds older game bytecode. Never commit `.env` or paste private keys into chat. The factory supplies the table lobby; each child game contract remains a one-round proof of concept, not a production game deployment.

## Official documentation

- [Zama Solidity guides v0.12](https://docs.zama.org/protocol/solidity-guides/v0.12/readme.md)
- [Zama Hardhat testing](https://docs.zama.org/protocol/solidity-guides/v0.12/development-guide/hardhat/run_test.md)

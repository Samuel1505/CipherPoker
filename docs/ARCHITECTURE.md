# Cipher Poker Architecture

## First milestone

The first milestone is a two-player, five-card showdown on Ethereum Sepolia. Deal version 7 integrates progressive private dealing, player-specific card access, encrypted category-aware hand scoring, winner comparison, verified public reveal, and phase timeouts. Its two-wallet end-to-end test has passed on Sepolia. Table factory version 4 supports invited/public table creation, joining, cancellation, and lobby expiry; match history and the frontend remain unimplemented.

## Recommended system boundaries

- `smartcontract/` owns table state, player authorization, encrypted state, FHE computation, and verified settlement.
- `web/` will own wallet connection, client-side encryption/decryption requests, transaction status, and presentation. It must not be trusted for game rules or settlement.
- Ethereum Sepolia stores public lifecycle state and ciphertext handles. FHEVM and its relayer process encrypted operations and authorized decryption requests.

Current and planned implementation layout:

```text
docs/ARCHITECTURE.md
smartcontract/
  contracts/CipherPokerFHEPOC.sol
  contracts/CipherPokerDealPOC.sol
  contracts/CipherPokerTableFactory.sol
  contracts/PokerFHEEvaluator.sol
  contracts/CipherPokerEvaluatorPOC.sol
  src/referencePokerEvaluator.ts
  test/CipherPokerFHEPOC.ts
  test/CipherPokerDealPOC.ts
  test/CipherPokerEvaluatorPOC.ts
  test/CipherPokerTableFactory.ts
  test/ReferencePokerEvaluator.ts
  contracts/CipherPoker.sol       # after the proofs are integrated
web/
  app/
  lib/                            # wallet, contract, and FHE client integration
```

## Private values and ACL model

Each player encrypts their input for the target contract and binds it to their wallet address. `FHE.fromExternal` validates the ciphertext and proof. The contract grants `FHE.allowThis(value)` so it can use the value in later transactions, and `FHE.allow(value, player)` so only the submitting player can user-decrypt that value. The opponent is not granted access. The FHE proof of concept tests this boundary by attempting decryption with the other player's signer.

Encrypted card values must not be emitted as plaintext, placed in URLs, logged, or persisted in public browser storage. A ciphertext handle can be publicly readable without its plaintext being publicly decryptable; ACL permissions must be checked independently of handle visibility.

## Result reveal

The comparison result remains encrypted while the contract evaluates it. Once both submissions exist, the contract marks only the encrypted outcome as publicly decryptable. A client requests asynchronous public decryption from the relayer and submits the ABI-encoded clear outcome plus its decryption proof. The contract calls `FHE.checkSignatures` against the exact result handle before recording the winner or a tie. Settlement is one-shot and replay-protected by the round phase.

Private card viewing uses user decryption and player-specific ACL. Winner reveal uses public decryption and an onchain proof check. These are separate flows with different audiences.

## Private dealing proof

`CipherPokerDealPOC` samples ten encrypted card IDs for a two-player five-card deal. For the current card position it generates two independent `euint8` candidates. A candidate is valid only when its raw random value is less than 208 and its modulo-52 card ID is distinct from all previously accepted IDs. Since 208 is divisible by 52, every card ID has exactly four accepted preimages; this avoids modulo bias. The contract selects the first valid candidate, or the second if only it is valid.

For each position, the relayer publicly decrypts only the encrypted validity flag and returns a proof checked by `FHE.checkSignatures`. If both candidates are invalid, the accepted-card counter does not advance and either player can retry that same position. If a candidate is valid, only that encrypted card is retained. The ten cards remain inaccessible through the player getter until all positions are accepted; then each card is ACL-granted only to its owner. Rejection reveals that the current draw was retried, not any card ID. Each accepted draw is uniform among the remaining cards, producing an ordered sample without replacement.

Progressive per-card validation avoids the high-HCU 10-card batch while trading it for multiple transactions and asynchronous validations. Each phase has a 15-minute deadline. An expired validation returns to the retryable state; an abandoned partial deal, incomplete evaluation, or expired public reveal aborts without assigning a winner. Local tests cover rejected-draw retries, uniqueness, hidden partial cards, player-only card and score decryption, timeout paths, and verified settlement. The two-wallet Sepolia run also completed dealing, ACL checks, encrypted scoring, and verified reveal. Exact uniformity depends on the FHEVM random source behaving as documented; randomness trust assumptions still need a security review.

Deal version 8 (retry windows are now deadline-bound, so a stalled retry aborts instead of hanging) passed the full two-wallet Sepolia run at `0xE8FB42BcA22d16077352D8Ce4a324cf46c07E9a1`. Factory version 5 is deployed at `0xbEa5ff3943D6BE46A15268b122a29e15eB14b217`; its invited create/join test passed on Sepolia and deployed version-8 game `0x32c4bDA86e06A68AeB69b42aFD31eAa2C1670408`. The verified version-7 deal deployment is `0x6E7CD7D30E7c39D1cbf8202953f356B1ce5ba8a5` and is settled. It supports one round and is not a production game deployment. Table factory version 4 is deployed at `0xEAB72940c8a186fB656CAC759218d9671e8cc687`; its invited create/join test passed, producing version-7 game `0x1Cc7D154fdD24F2EC0DB8C487F37EFC357CbE824`. Factories embed their child-game bytecode, so the earlier version-3 factory at `0x601716DaA01B0f590135d07a6C15d6f1AC8b123c` must not be used to create version-7 games. Deploy a fresh factory whenever child-game bytecode changes.

## Hand evaluation

Card IDs use `(rank - 2) * 4 + suit`, with rank values 2 through 14 and four suit values. The plaintext reference evaluator is implemented in `smartcontract/src/referencePokerEvaluator.ts` and tested for all nine categories, the ace-low wheel, ties, kickers, two-pair ordering, and invalid inputs.

`PokerFHEEvaluator.evaluate` homomorphically sorts encrypted ranks, detects all nine standard categories, computes category-specific tie breakers, and packs the result into an encrypted 64-bit score. Either seated player may call `CipherPokerDealPOC.evaluateHand` for either hand, but the resulting encrypted score is user-decryptable only by that hand's owner. After both scores are submitted, the contract compares them encrypted and exposes only the winner/draw result for proof-verified public reveal. `CipherPokerEvaluatorPOC` tests deterministic encrypted hands against the plaintext oracle, including all categories and the ace-low wheel. The Sepolia round has also passed end to end. More exhaustive tie-break vectors and a security/compute review remain appropriate before production use. The original `CipherPokerFHEPOC` remains a separate primitive proof.

## Toolchain decision

The existing contract starter uses Hardhat 3. The current documented Zama FHEVM Hardhat plugin release declares a Hardhat 2 peer dependency; Zama's current template uses Hardhat 2.28.x. The contract workspace therefore moves to Hardhat 2 for the FHE proof. The Next.js workspace is unchanged. This is a compatibility requirement, not a preference for the older toolchain.

The contracts use the Zama Solidity library and `ZamaEthereumConfig`. Local Hardhat mock tests provide fast feedback but do not demonstrate real FHE encryption. Repeat the end-to-end Sepolia match after behaviorally significant contract changes.

## Validation order and risks

1. Prove encrypted external inputs, comparison, owner-only user decryption, and verified public result reveal in local mocks and Sepolia. This slice has passed on Sepolia.
2. Validate progressive private dealing, range rejection, uniqueness, ACL, full category scoring, and verified winner reveal on Sepolia. Deal version 7 has passed.
3. Strengthen evaluator tie-break/property tests and benchmark gas/HCU across category paths.
4. Deploy the versioned table factory and validate create/join on Sepolia. Factory version 4 with a version-7 child game has passed.
5. Add the frontend against the deployed factory and child game ABI.
6. Expand each one-round child into a full match lifecycle with repeat rounds and history.

Critical risks are FHEVM randomness trust assumptions, repeated per-card retry cost and latency, ACL/decryption behavior in real relayer infrastructure, and the cost/latency of encrypted hand evaluation. No real funds are in scope.

## Verified documentation

- [Zama Solidity guides v0.12](https://docs.zama.org/protocol/solidity-guides/v0.12/readme.md)
- [Encrypted inputs](https://docs.zama.org/protocol/solidity-guides/v0.12/smart-contract/inputs.md)
- [ACL](https://docs.zama.org/protocol/solidity-guides/v0.12/smart-contract/acl.md)
- [Encrypted operations and random generation](https://docs.zama.org/protocol/solidity-guides/v0.12/smart-contract/operations.md)
- [Public decryption](https://docs.zama.org/protocol/solidity-guides/v0.12/smart-contract/oracle.md)
- [Hardhat plugin and testing](https://docs.zama.org/protocol/solidity-guides/v0.12/development-guide/hardhat/write_test.md)
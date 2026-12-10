# Cipher Poker — Product Requirements Document (PRD)

**Working title:** Cipher Poker  
**Tagline:** Private Hands. Fairer Games. Onchain.  
**Product type:** Two-player confidential onchain poker game  
**Target network:** Ethereum Sepolia  
**Core technology:** Zama FHEVM  
**Document status:** Product and technical proposal — implementation decisions must be validated against the current Zama SDK and contract APIs.

---

## 1. Executive summary

Cipher Poker is a multiplayer onchain poker game in which players' private cards remain encrypted while the smart contract performs the game logic needed to determine a fair result.

Traditional onchain poker has a fundamental privacy problem: blockchain state is public. If hole cards are stored as ordinary values, opponents and observers can inspect them. Moving the game offchain can hide the cards, but it also moves important game logic and trust assumptions away from the blockchain.

Cipher Poker explores a different approach. Players submit encrypted card and action data; the contract evaluates the relevant game state using Zama's Fully Homomorphic Encryption (FHE) capabilities; and only the information required for a legitimate game event is revealed.

The initial release is deliberately a small, two-player poker experience. It prioritizes a working confidential-card lifecycle, a defensible dealing process, a correct hand evaluator, and a clear end-to-end demo over complex casino features.

## 2. Problem and opportunity

### Problem

- Public blockchains expose ordinary contract storage and transaction data.
- Poker depends on private information: a player's hand must not be visible to opponents.
- A game that relies entirely on a centralized server to hold cards requires players to trust that server.
- Random card dealing must avoid duplicates and must be difficult to manipulate.
- The winner must be determined consistently, without prematurely exposing private cards.

### Opportunity

Zama FHEVM enables contracts to operate on encrypted values. This creates an opportunity to build game mechanics where the contract can process information without first turning it into public plaintext.

Cipher Poker uses that capability for a familiar game mechanic: private cards and fair hand evaluation.

## 3. Product vision and goals

**Vision:** Make private, verifiable multiplayer games practical on public blockchains.

### Primary goals

1. Keep each player's hole cards confidential from the opponent and public observers during play.
2. Ensure card dealing is fair, non-duplicative, and resistant to player manipulation.
3. Evaluate the completed hands using a transparent and deterministic ruleset.
4. Reveal only what is necessary to settle the round.
5. Deliver a polished, understandable experience that demonstrates why FHE matters.

### Non-goals for the first release

- Real-money gambling or production wagering.
- Multi-table tournaments, leaderboards with prizes, or staking.
- Side pots, complex betting structures, and advanced casino rules.
- A full production-grade poker platform.
- A claim that FHE alone solves every fairness, collusion, randomness, or availability concern.

## 4. Target users

- **Crypto-native players:** Want to play games directly with a wallet.
- **Privacy-conscious players:** Want their private cards and strategy protected.
- **Web3 developers and judges:** Need to understand and verify the FHE use case.
- **Spectators:** Should be able to follow public game events without seeing hidden information.

## 5. Proposed game format

### Recommended MVP: two-player five-card showdown

The first version should use a simplified five-card poker showdown rather than full Texas Hold'em.

A round consists of:
1. Two players connect wallets and join a table.
2. The contract creates a round and records both players.
3. The game obtains a fair shuffled deck or a securely generated deal sequence.
4. Each player receives five private cards through an authorized viewing/decryption flow.
5. Players choose a simple action, such as stand or fold, if the action phase is included in the first build.
6. The contract evaluates both hands while keeping the card values encrypted.
7. The game reveals the winner and only the information required to explain the result.
8. The round is marked complete and its public result is recorded.

**Important product decision:** The exact card-dealing architecture must be proven before implementation. A naïve approach that independently generates random card IDs can produce duplicate cards. The system needs a unique-deck permutation or another audited, non-duplicating deal design. Do not describe a random number as a shuffled deck unless the implementation actually guarantees uniqueness.

### Later expansion: simplified Texas Hold'em

After the MVP works, consider:
- Two private hole cards per player.
- Five shared community cards.
- Betting rounds.
- Fold, check, call, and raise.
- Pot accounting and settlement.

Do not make this expansion a dependency for the first submission.

## 6. Core user journeys

### Player journey

1. Player opens the game and connects an Ethereum Sepolia wallet.
2. Player creates a table or joins an available table.
3. The interface shows the opponent, round status, and transaction requirements.
4. The player receives their private cards through the supported encrypted-input/decryption workflow.
5. The player makes the available decision.
6. The game waits for both players and for any asynchronous FHE/decryption steps.
7. The contract resolves the match.
8. The UI displays the winner, hand category, transaction links, and round history.

### Spectator journey

1. Spectator opens a public match link.
2. Spectator sees players, public actions, round status, and settlement result.
3. Spectator does not see private cards before the permitted reveal.

## 7. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | Connect wallet on Ethereum Sepolia | Must |
| FR-02 | Create a two-player table | Must |
| FR-03 | Join an open table | Must |
| FR-04 | Track match lifecycle and player addresses | Must |
| FR-05 | Accept encrypted private card inputs or encrypted deal results | Must |
| FR-06 | Enforce player-specific access to private card data | Must |
| FR-07 | Prevent duplicate card assignment within a deck | Must |
| FR-08 | Evaluate poker hands correctly | Must |
| FR-09 | Reveal the winner only after resolution | Must |
| FR-10 | Display transaction status and asynchronous resolution state | Must |
| FR-11 | Provide match history and explorer links | Should |
| FR-12 | Support fold/stand actions | Should |
| FR-13 | Add full betting and pot accounting | Later |

## 8. Confidentiality and fairness requirements

### Confidentiality

- Hole cards must not be stored or emitted as plaintext before the authorized reveal.
- Access control must grant private card access only to the intended player and any explicitly required game component.
- The frontend must not expose secret card values through logs, analytics, URLs, browser storage, or public events.
- Public game events should communicate state transitions without leaking private inputs.
- Decryption permissions must be deliberately designed. A value being encrypted does not automatically mean only one player can decrypt it.

### Fairness

- The dealing process must guarantee no card is dealt twice in a round.
- Players must not be able to choose or replace their cards after learning the opponent's cards.
- Match state transitions must be enforced by the contract.
- The contract must reject duplicate, late, or out-of-order submissions.
- The random-generation and shuffle design must be documented, tested, and accurately described.
- If a player abandons a match, a deterministic timeout/refund or forfeiture policy must apply.

### Randomness design warning

Zama's encrypted randomness can be useful for game outcomes, but a 52-card deck is not simply a power-of-two range. A bounded random API with power-of-two constraints must not be used in a way that introduces modulo bias or duplicate cards. Research and test a suitable shuffle/permutation construction before committing to the architecture. If the MVP cannot securely implement a complete deck shuffle, reduce the game format or clearly scope the prototype rather than claiming production-grade poker fairness.

## 9. Technical approach

### Proposed stack

- **Smart contracts:** Solidity
- **Confidential computation:** Zama FHEVM
- **Development and tests:** Hardhat and the compatible Zama Hardhat tooling
- **Frontend:** Next.js and TypeScript
- **Wallet integration:** Wagmi and Viem
- **Styling:** Tailwind CSS
- **Network:** Ethereum Sepolia
- **FHE interaction:** Zama Relayer SDK and the currently supported client-side encryption/decryption workflow

Pin compatible package versions from the official Zama documentation. Do not assume APIs from older examples are still current.

### High-level architecture

1. **Frontend:** Connects wallets, renders tables, collects player actions, encrypts inputs, and manages asynchronous status.
2. **PokerGame contract:** Owns tables, player membership, round state, deadlines, encrypted card/action references, and settlement.
3. **FHEVM:** Performs the required operations on encrypted values and enforces ciphertext access permissions.
4. **Relayer/client SDK:** Supports the documented encryption, input submission, and decryption workflow.
5. **Ethereum Sepolia:** Stores contract state and transaction history.

### Contract responsibilities

- Create and join tables.
- Maintain a strict state machine.
- Validate player identity and round phase.
- Accept encrypted inputs with the required validation.
- Store encrypted card values and intermediate hand-evaluation state.
- Apply ACL permissions.
- Compute the hand ranking or comparison.
- Trigger the appropriate result-reveal flow.
- Settle the round and emit non-sensitive events.

### Frontend responsibilities

- Wallet connection and network checks.
- Table creation and joining.
- Player-specific private card display.
- Encryption and transaction submission.
- Loading, pending, failed, and completed states.
- Clear explanation of which information is private and which is public.
- Match history and explorer links.

## 10. Hand evaluation strategy

Poker hand evaluation is a major technical risk because the evaluator must work correctly over encrypted card values.

The implementation should:
1. Define one canonical card encoding, such as rank and suit fields.
2. Define and test the complete ranking rules in a plain reference implementation.
3. Build an encrypted evaluator using supported FHE comparisons, equality checks, and conditional selection.
4. Compare encrypted evaluator outcomes against the reference evaluator across exhaustive or carefully generated test vectors.
5. Test ties and kickers, not just broad hand categories.
6. Measure encrypted operation count, gas, latency, and relayer requirements.

For the MVP, consider a smaller, explicitly defined subset of poker rankings if a complete encrypted evaluator cannot be delivered reliably. The rules must be visible to players and judges.

## 11. Data and state model

Illustrative entities:

- **Table:** table ID, creator, opponent, status, created timestamp.
- **Round:** round ID, table ID, phase, deadline, winner, public result status.
- **PlayerRound:** player address, encrypted card handles, action, submission status.
- **EncryptedHand:** encrypted card values and encrypted ranking/intermediate values.
- **Settlement:** winner, result category, completion timestamp, transaction reference.

The exact Solidity structs and FHE types should be finalized after validating storage and ACL constraints in the current FHEVM version.

## 12. UX and visual direction

**Visual identity:** Premium, focused, dark poker-room aesthetic. Use deep navy/black surfaces, restrained violet or electric-blue highlights, subtle card-table textures, and high-contrast card faces.

The interface should make privacy understandable:
- Use a lock indicator for private cards.
- Show a clear distinction between “your private hand” and “public table state.”
- Show “encrypted submission received” without displaying secret values publicly.
- Use explicit states such as Waiting for opponent, Resolving encrypted hand, Awaiting reveal, and Round complete.
- Avoid fake instant resolution when a relayer or decryption request is pending.

## 13. Security and abuse considerations

- Reentrancy and access-control review for settlement functions.
- Strict phase checks and replay protection.
- Duplicate submission prevention.
- Deadline and abandoned-player handling.
- No reliance on frontend-only validation.
- No plaintext secrets in events or logs.
- Correct ciphertext validation and ACL setup.
- Tests for malicious ordering, stale rounds, invalid ciphertexts, and unauthorized access.
- Review whether the dealing design permits a player, deployer, or operator to influence the deal.
- Do not handle real funds in the hackathon MVP.

## 14. Testing and acceptance criteria

The MVP is acceptable when:

- Two distinct wallets can create and join a match on Sepolia.
- Both players can receive their own private cards.
- One player cannot access the opponent's private cards through the intended client flow.
- The game prevents duplicate cards in a round.
- The encrypted evaluator produces the correct result for the supported hand rules.
- The winner is revealed only after the round reaches the correct phase.
- Unauthorized callers cannot change match state or settle a match.
- The frontend accurately handles pending and failed FHE/decryption operations.
- At least one complete end-to-end match is demonstrated on Sepolia using real FHE infrastructure, not only local mock tests.
- Documentation explains the dealing, privacy, evaluation, and reveal model.

## 15. Delivery plan

A realistic short hackathon sequence:

1. **Architecture proof:** Validate encrypted inputs, ACL, decryption, and a minimal encrypted comparison on Sepolia.
2. **Game state:** Implement table creation, joining, phases, deadlines, and player validation.
3. **Dealing proof:** Implement and test a non-duplicating deal design.
4. **Evaluator:** Implement the agreed hand-ranking subset and compare against reference tests.
5. **Frontend:** Build wallet, table, private-hand, and resolution screens.
6. **Integration:** Complete real Sepolia end-to-end matches.
7. **Submission polish:** Documentation, deployed site, transaction references, demo video, and project write-up.

## 16. Risks and mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Secure deck shuffle is harder than expected | Critical | Prove shuffle first; reduce scope if needed |
| Encrypted evaluator is too expensive or slow | High | Limit hand rules for MVP; benchmark early |
| ACL/decryption UX is confusing | High | Prototype player-only card viewing before UI polish |
| Asynchronous relayer operations cause delays | Medium | Model pending states explicitly |
| Player abandons match | Medium | Add deadlines and deterministic timeout rules |
| Local mocks hide Sepolia issues | High | Run real Sepolia tests early and repeatedly |

## 17. Success metrics

- A complete two-player round can be played end to end.
- Private cards remain inaccessible to the opponent before reveal.
- No duplicate cards occur in the supported dealing model.
- The evaluator passes its reference test suite.
- The game settles only through valid contract transitions.
- A new user can understand the rules and play without developer assistance.
- The demo clearly explains what is encrypted, what is computed, and what is revealed.

## 18. Submission narrative

**Short pitch:**  
“Cipher Poker is private poker for public blockchains. Players keep their cards encrypted while Zama-powered smart contracts evaluate the game and determine the winner. It brings confidentiality to a game where hidden information is not a bonus — it is the entire point.”

**Core message:**  
Cipher Poker demonstrates that FHE can make public blockchain games more private without moving the essential game logic into a trusted centralized server.

---

## Appendix: implementation principles

- Treat the current Zama documentation as the source of truth for APIs and supported operations.
- Keep the first release small and demonstrably correct.
- Do not claim a secure shuffle, private dealing, or fair randomness until it is tested.
- Separate the plaintext reference evaluator from the encrypted evaluator so results can be compared.
- Never use mock-only test success as proof of production Sepolia functionality.

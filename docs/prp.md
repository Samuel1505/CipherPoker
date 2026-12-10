# Cipher Poker — Engineering Kickoff

You are acting as a senior blockchain protocol engineer, Solidity engineer, and product-focused full-stack architect.

We are starting **Cipher Poker**, a confidential onchain poker game powered by Zama's Fully Homomorphic Encryption (FHEVM).

Your responsibility is to architect and build this project to a high engineering standard. Think like a senior protocol engineer: understand the problem, validate the architecture, identify risks, and then implement the solution incrementally.

## 1. Project identity

**Project:** Cipher Poker

**Tagline:** Private Hands. Fairer Games. Onchain.

**Overview:**

Cipher Poker is an onchain poker game where players can keep their private cards confidential while smart contracts evaluate the game and determine the winner using Zama's FHE technology.

Traditional blockchain games expose their state publicly. Poker cannot work fairly if opponents can inspect each other's cards before the game ends.

Cipher Poker uses Fully Homomorphic Encryption to make confidential gameplay possible on a public blockchain.

The goal is to demonstrate that a smart contract can process encrypted game information without exposing private player data prematurely.

## 2. First, understand the product

Find and thoroughly read the Cipher Poker PRD (`PRD.md`) in the project workspace.

Treat it as the primary product specification.

Pay particular attention to:

- Product vision and objectives.
- Core gameplay loop.
- Private card handling.
- Fair card dealing and randomness.
- Encrypted hand evaluation.
- Access control and decryption.
- Contract architecture.
- Frontend requirements.
- Security and acceptance criteria.

Do not ignore the difficult requirements just to make the application appear functional.

## 3. Critical architectural principle

**FHE must be fundamental to the gameplay.**

We are not building a conventional poker application with an encrypted variable added somewhere.

The architecture must ensure that:

- Private cards are not exposed publicly.
- Players cannot inspect their opponents' cards prematurely.
- Encrypted information can be processed by the smart contract.
- Hand evaluation happens through confidential computation.
- Only authorized parties can access private information.
- The winner is determined through verifiable contract logic.
- The final result is revealed through a properly implemented decryption workflow.

Do not simulate encryption using ordinary Solidity variables.

Do not store private card values as plaintext and pretend they are confidential.

## 4. Technology stack

Use the following stack unless the PRD or current official documentation reveals a technical incompatibility:

**Smart contracts**
- Solidity
- Zama FHEVM
- Hardhat
- TypeScript-based contract tests

**Frontend**
- Next.js
- TypeScript
- Tailwind CSS
- Wagmi
- Viem

**Blockchain**
- Ethereum Sepolia

**Confidential computation**
- Zama FHEVM
- Zama Relayer SDK
- Supported encrypted input and decryption workflows

Use compatible, currently supported package versions.

Consult the official Zama documentation before implementing FHE functionality:

https://docs.zama.org/protocol

Do not rely blindly on outdated tutorials, deprecated methods, or remembered APIs. Verify every FHE operation against the documentation corresponding to the installed SDK version.

## 5. Architecture validation — do this before building features

There are several technically difficult parts of this project. Investigate and resolve them before committing to the implementation.

### A. Private card dealing

We need a fair way to deal cards without exposing their values.

A standard deck contains 52 unique cards.

Independent random card generation is NOT sufficient because it can produce duplicate cards.

Investigate a suitable deck-shuffling or permutation mechanism that:

- Prevents duplicate cards.
- Cannot be manipulated by either player.
- Does not expose private cards prematurely.
- Works with the capabilities and limitations of Zama FHEVM.
- Can be tested on Ethereum Sepolia.

Pay particular attention to encrypted randomness, bounded random generation, uniqueness, and modulo bias.

Do not claim we have a fair shuffle until the implementation actually supports that claim.

### B. Private card access

Determine how each player can securely view their own cards without exposing them to the opponent.

Understand Zama's ACL system, encrypted inputs, and user-specific decryption permissions.

Document exactly who can decrypt each encrypted value and at what stage.

### C. Encrypted hand evaluation

Investigate how to evaluate poker hands using encrypted values.

Start with a clearly defined card representation and a conventional reference evaluator.

Then determine how to implement encrypted comparisons, equality checks, and conditional selection.

Do not immediately attempt a complicated encrypted evaluator without proving the basic operations first.

### D. Winner determination

The contract must determine the winning player without exposing private cards prematurely.

Determine the correct encrypted comparison and result-reveal workflow.

### E. Asynchronous operations

Understand that FHE operations and decryption workflows may involve asynchronous relayer interactions.

The application must handle pending, successful, and failed operations correctly.

Never fake an instant result when the underlying process has not completed.

## 6. Implementation strategy

Build incrementally.

### Phase 1 — Repository reconnaissance and architecture

- Inspect the current workspace.
- Identify existing code, dependencies, conventions, and configuration.
- Read the PRD.
- Verify current Zama APIs and tooling.
- Identify architectural risks.
- Design the contract and frontend architecture.
- Define the match lifecycle and data structures.
- Document the card representation, dealing approach, ACL model, and decryption flow.

Create an `ARCHITECTURE.md` documenting the decisions and their rationale.

Do not overwrite existing project work without understanding it.

### Phase 2 — FHE proof of concept

Before implementing the complete poker game, prove the most important technical assumptions.

Build a minimal working example demonstrating:

1. Encrypted card-like inputs.
2. Encrypted equality or comparison.
3. ACL-controlled access.
4. An authorized decryption workflow.
5. A verified result.

Use the official Zama tooling.

Test with local mocks first, then validate against real Sepolia infrastructure as early as possible.

### Phase 3 — Smart contract implementation

Build the poker game contract with:

- Table creation.
- Player registration.
- Match lifecycle.
- Card dealing.
- Encrypted private card storage.
- Player-specific access control.
- Player actions.
- Encrypted hand evaluation.
- Winner determination.
- Result reveal.
- Match settlement.
- Timeout and invalid-state handling.

Use explicit state transitions and enforce all critical rules onchain.

### Phase 4 — Frontend implementation

Build the complete player experience:

- Landing page.
- Wallet connection.
- Poker lobby.
- Create and join table.
- Private card display.
- Player actions.
- Opponent status.
- Encrypted submission feedback.
- Resolution state.
- Winner announcement.
- Match history.

Make the interface communicate privacy clearly. Players should understand what is private, what is public, and what is being processed.

### Phase 5 — Integration and verification

- Connect frontend and contracts.
- Test with two separate wallets.
- Verify private card access.
- Test duplicate-card prevention.
- Test hand rankings and ties.
- Test unauthorized access.
- Test asynchronous decryption.
- Test failure and timeout conditions.
- Deploy and test on Ethereum Sepolia.

Local mock tests are not sufficient evidence that the application works with real FHE infrastructure.

## 7. Product and engineering standards

I want production-quality engineering, not a hackathon prototype held together with shortcuts.

Follow these principles:

- Clear separation of concerns.
- Small, understandable contract functions.
- Strong typing throughout the TypeScript codebase.
- Explicit error handling.
- Reusable frontend components.
- Well-defined state machines.
- Comprehensive tests for critical game logic.
- No unnecessary abstractions.
- No hardcoded fake blockchain data in production flows.
- No fabricated transaction states.
- No security-critical frontend-only validation.

For the frontend, aim for a premium, immersive poker experience. Avoid generic dashboard aesthetics.

The UI should feel like a polished private poker room: sophisticated dark surfaces, carefully designed cards, restrained neon accents, smooth transitions, and excellent loading and empty states.

Prioritize usability and clarity over excessive animations.

## 8. How I want you to work

Before writing implementation code:

1. Explain the architecture you recommend.
2. Explain how encrypted cards will be dealt and kept private.
3. Explain how the contract will evaluate hands.
4. Identify any Zama limitations or unresolved technical assumptions.
5. Present the proposed directory structure.
6. Identify the riskiest components and how you intend to validate them.

Then begin implementation in small, verifiable milestones.

Do not spend time generating an enormous implementation plan without producing working code.

Do not silently make major architectural compromises. Explain them and propose alternatives.

If something is technically impossible or unsuitable with the current FHEVM implementation, tell me directly rather than building a misleading workaround.

## 9. Immediate objective

Start with repository reconnaissance, PRD analysis, architecture design, and the FHE proof of concept.

Our first major milestone is:

**Two players must be able to participate in a poker round where private card information remains confidential, the game can process the required encrypted information, and the winner can be determined correctly.**

Everything else comes after this works.

We are building Cipher Poker to demonstrate a genuine use case for Zama FHEVM, with a functional product, technically defensible architecture, and polished user experience.

Let's build it properly.
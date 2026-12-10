# CipherPoker

**Where every card stays encrypted.**

A two-player, five-card poker showdown on Ethereum Sepolia, dealt and compared entirely under Zama FHE. Nobody sees a hand: not the chain, not your opponent, not us. Only the verified winner is revealed.

> Testnet only. No wagering, no pot, no real funds. Built for the Zama Developer Program (v0.1).

- **Frontend:** `web/` (Next.js 16, wagmi/viem, Zama SDK)
- **Contracts:** `smartcontract/` (Hardhat 2, Zama FHEVM Solidity)
- **Docs:** [`docs/demo.md`](docs/demo.md) (user flow and demo script) · [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · [`docs/PRD.md`](docs/PRD.md)

---

## Overview

Two players sit at a table, each receives five private cards, and the contract decides who has the better hand. The point is the privacy model:

| | Who can see it |
|---|---|
| Your five cards | Only you (decrypted with a wallet-signed request) |
| Your opponent's cards | Nobody, ever |
| The deck | Nobody. A plaintext deck never exists, anywhere |
| Hand scores | Only the hand's owner (optional) |
| The outcome (player one / player two / draw) | Everyone, with a proof the contract verifies |

A round, in order: connect wallet, create or join a table, deal ten unique cards under encryption, each player privately reveals their own hand, the contract scores and compares both hands on ciphertext, and only the winner is decrypted and settled on-chain. Every phase has a 15-minute deadline, so a player who stalls cannot freeze the game.

## The problem

Poker is a game of hidden information, and public blockchains have no secrets.

- **On-chain state is public.** If cards are ordinary contract storage or calldata, every observer, including your opponent, can read them. The game is over before it starts.
- **Moving the game off-chain moves the trust.** A server that holds the deck and scores the hands can peek, deal itself good cards, or lie about the result. Players have to trust the operator.
- **Fair dealing is hard.** Independent random draws produce duplicate cards. A real deal needs a unique sample without replacement, with randomness no player can bias.
- **Settlement must be honest.** The winner has to be computed from hands nobody can see and revealed without leaking the hands themselves.

## Why FHE, not ZK

Zero-knowledge proofs are excellent at one thing: letting a party who knows some data prove a statement about it without revealing it. Poker's hard part is different. The secret is *shared state that nobody owns*, and the contract has to *compute on it*.

- **ZK needs a prover who knows the plaintext.** Who knows the deck? If one player does, they can cheat; if the contract does, it is not secret. ZK-based poker ("mental poker") works around this by making players shuffle and re-encrypt the deck in turn, then prove each step. That is an interactive, multi-round protocol among the players.
- **Interactive protocols have liveness and collusion costs.** Every player must be online for every step, one dropout stalls the table, and each step needs a proof. The more players or rounds, the heavier it gets.
- **The contract cannot compute on a ZK-hidden value.** A proof says "this statement is true", but the chain still cannot add, compare, sort or select on the hidden cards. Scoring and comparing hands would need yet more circuits and more rounds of proofs.
- **FHE lets the contract itself be the dealer.** With fully homomorphic encryption the contract holds ciphertext state and operates on it directly: draw a random card, check it is not a duplicate, rank five cards, compare two hands. The deck is never decrypted. There is no trusted dealer and no multi-party shuffle protocol.

What FHE trades off, honestly:

- **Trust moves, it does not vanish.** Decryption is performed by Zama's threshold KMS network, and results come back with a signature the contract verifies. You trust that network's threshold assumptions, and that the FHEVM random source behaves as documented (this needs a proper security review before production).
- **It is slower and costlier.** Every encrypted operation has a gas/HCU cost, so a deal is done one card at a time: two transactions per card (a private draw, then a verified finalize), so about 20 confirmations for ten cards. Latency is minutes, not seconds.
- **ZK is not wrong.** For proving a known fact, or for protocols with a naturally interactive structure, ZK is the right tool. For *a contract that must compute on state no single party can see*, FHE is the better fit, and that is the shape of this game.

## Solution and architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js app<br/>wagmi · viem · Zama SDK]
  end
  subgraph Sepolia
    F[TableFactory v5<br/>lobby: create / join / cancel / expire]
    G[DealPOC v8 game<br/>one per table, one round]
    E[PokerFHEEvaluator<br/>encrypted scoring]
  end
  subgraph Zama protocol
    R[Relayer + coprocessor]
    K[KMS<br/>threshold decryption]
  end
  UI -- txs --> F
  F -- deploys on join --> G
  G --- E
  UI -- txs --> G
  UI -- user decrypt (EIP-712) / public decrypt --> R
  R --> K
  G -. FHE ops + ACL .-> R
```

**Components**

| Piece | Responsibility |
|---|---|
| `CipherPokerTableFactory` | The lobby. Creates open or invite-only tables (24 h TTL), and deploys a fresh game contract for the two players when someone joins. |
| `CipherPokerDealPOC` | One round between two players: private dealing, ACLs, encrypted scoring, comparison, verified settlement, phase deadlines. |
| `PokerFHEEvaluator` | Library that homomorphically sorts ranks, detects all nine hand categories and packs a 64-bit score. |
| `web/` | Wallet connection, deal/reveal/showdown orchestration, decryption requests, presentation. Not trusted for rules or settlement. |
| Zama relayer + KMS | Run FHE operations and perform authorized (user) and public decryptions, returning a signed proof. |

**Game phases** (enforced by the contract, each with a 15-minute deadline):

```
Ready ─ startDeal ─▶ AwaitingValidation ─ valid draw ───▶ Dealing ─ startDeal ─▶ (next card)
                              │                              
                              └─ rejected draw ─▶ RetryRequired ─ startDeal ─▶ AwaitingValidation
(after card 10)  Dealt ─ evaluateHand ×2 ─▶ AwaitingShowdown ─ finalizeShowdown ─▶ Settled
(any phase past its deadline, via expirePhase)  ─▶ Aborted (no winner)
```

**How it works**

1. **Private dealing.** For each card position the contract draws two encrypted random candidates. A candidate is valid only if its raw value is below 208 (208 is divisible by 52, so there is no modulo bias) and its card id is not already dealt. Only one encrypted bit, "was the draw valid?", is publicly decrypted, with a KMS proof checked by `FHE.checkSignatures`. A rejected draw reveals nothing about any card and is simply retried. The result is an ordered sample without replacement.
2. **Player-only access.** After ten cards are dealt, each card handle is ACL-granted (`FHE.allow`) only to its owner. A player signs an EIP-712 message and the relayer returns plaintext to them alone. The opponent is never granted access.
3. **Encrypted scoring and comparison.** `evaluateHand` runs the evaluator on ciphertext and stores an encrypted score. Once both exist, the contract compares them and produces one encrypted outcome (`0` draw, `1` player one, `2` player two).
4. **Verified reveal.** Only that outcome is made publicly decryptable. Anyone submits the decrypted value and proof to `finalizeShowdown`, which verifies the signature against the exact handle before settling. Settlement is one-shot.
5. **Timeouts.** If a phase deadline passes, anyone can call `expirePhase()`. An expired draw validation gets one more window; anything else aborts the round with no winner.

Card ids follow `(rank - 2) * 4 + suit` (ranks 2 to 14). The plaintext reference evaluator in [`smartcontract/src/referencePokerEvaluator.ts`](smartcontract/src/referencePokerEvaluator.ts) is the source of truth that the encrypted evaluator is tested against. For the full design, ACL model and risks, see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

**Deployed on Sepolia (chain id 11155111)**

| | Address |
|---|---|
| Table factory v5 | `0xbEa5ff3943D6BE46A15268b122a29e15eB14b217` |
| Game contract (deal v8) | Deployed by the factory per table; find it on the table page or via `getTable(id).gameAddress` |

## How to run

### Prerequisites

- Node.js 20 or newer (developed on Node 24) and npm
- A browser with a wallet extension (for example MetaMask)
- Two Sepolia wallets with test ETH if you want to play a full round (a round takes roughly 25 transactions)

### Run the app

```sh
cd web
npm install
npm run dev          # http://localhost:3000
```

The app talks to the deployed Sepolia factory by default. Optional configuration in `web/.env.local` (only `NEXT_PUBLIC_*` values are used; there are no secrets in the frontend):

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_FACTORY_ADDRESS` | factory v5 above | Use a different factory deployment |
| `NEXT_PUBLIC_SEPOLIA_RPC_URL` | public Sepolia RPC | Strongly recommended: a dedicated RPC. The free public one rate-limits and lags behind the chain. |

Production build and checks:

```sh
npm run lint
npm run build && npm start
```

### Play a round

Open the app, connect a wallet on Sepolia, and follow the walkthrough in [`docs/demo.md`](docs/demo.md): create a table with one wallet, join with another, deal, reveal each hand privately, then score and settle. No wallet? Open `/table/3` to watch a finished round as a spectator.

### Contracts

```sh
cd smartcontract
npm install
npm run compile
npm test             # local FHEVM mock tests, no network or keys needed
```

Local tests use the FHEVM mock runtime. They check contract logic but not real encryption or relayer behaviour, so behaviourally significant changes should be re-run on Sepolia.

**Sepolia integration tests and deployment** (need two funded wallets):

```sh
cp .env.example .env     # then fill in the values below; .env is gitignored
```

| `.env` value | Meaning |
|---|---|
| `SEPOLIA_RPC_URL` | RPC endpoint |
| `SEPOLIA_PRIVATE_KEY` / `SEPOLIA_PLAYER_TWO_PRIVATE_KEY` | Two **distinct, throwaway testnet** keys. Never use a wallet that holds real funds, and never commit or paste these. |
| `SEPOLIA_TABLE_FACTORY_ADDRESS` (optional) | Reuse an existing factory |

```sh
npm run test:sepolia:deal       # full deal, decrypt and verified-reveal round
npm run test:sepolia:factory    # factory create/join and game deployment
npm run deploy:sepolia:factory  # deploy a new factory
```

A factory embeds its child-game bytecode, so deploy a new factory whenever the game contract changes, then point the web app at it with `NEXT_PUBLIC_FACTORY_ADDRESS` and copy the new ABIs into `web/lib/abi/`.

## Project layout

```text
smartcontract/     Hardhat 2 workspace
  contracts/       CipherPokerTableFactory, CipherPokerDealPOC, PokerFHEEvaluator, proofs of concept
  src/             Plaintext reference evaluator (source of truth)
  test/            Local mock tests and Sepolia integration tests
web/               Next.js 16 app
  app/             Landing page, lobby, table routes
  hooks/           All chain logic (tables, game state, deal, cards, showdown)
  components/      Presentation (cards, felt table, lobby)
  lib/             Contract config, ABIs, helpers
docs/              PRD, architecture, demo script
```

## Status and limits

- **v0.1, testnet only.** One round per game contract; start a new table to play again. Repeat rounds and match history are not built.
- **Verified:** local contract tests (25 passing); full two-wallet rounds on Sepolia, both through the contract tests and by driving the real UI (deal, private reveal, showdown, expire/abort).
- **Not yet verified:** behaviour with a real browser-extension wallet's popups and rejections, the draw (tie) result screen, and lobby cancel/expire from the UI.
- **Not audited.** The FHEVM randomness assumptions, per-card retry cost and the evaluator's gas/HCU profile still need a security and performance review before any production use.

## License

Contracts carry the `BSD-3-Clause-Clear` SPDX identifier. Add a top-level `LICENSE` file before publishing.

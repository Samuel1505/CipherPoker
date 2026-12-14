<div align="center">

# CipherPoker

### Where every card stays encrypted.

Poker where the smart contract deals, scores and compares hands it can never read.<br>
Two players, five cards each, on Ethereum. The only thing ever revealed is who won, with a proof anyone can verify.

[![Live app](https://img.shields.io/badge/live%20app-cipherpoker.vercel.app-e8a93a?style=for-the-badge)](https://cipherpoker.vercel.app)
&nbsp;![Network](https://img.shields.io/badge/network-Sepolia%20testnet-5b6b8c?style=for-the-badge)
&nbsp;![FHE](https://img.shields.io/badge/encryption-Zama%20FHE-1f6f4a?style=for-the-badge)

[**Live app**](https://cipherpoker.vercel.app) · [How to play](docs/userflow.md) · [Demo video script](docs/demo.md) · [Architecture](docs/ARCHITECTURE.md) · [PRD](docs/PRD.md)

<img src="docs/img/landing.jpg" alt="CipherPoker landing page: a painted sci-fi cantina poker table with the wordmark and tagline" width="860">

</div>

> **Testnet only.** Ethereum Sepolia, no wagering, no pot, no real funds. Built on Zama's fully homomorphic encryption (FHE) for the Zama Developer Program, v0.1.

## Try it in 30 seconds

| You have | Do this |
|---|---|
| Nothing but a browser | Open a finished round as a spectator: [`/table/9`](https://cipherpoker.vercel.app/table/9) or [`/table/3`](https://cipherpoker.vercel.app/table/3). You will see the felt table, the winner, and sealed cards you cannot read. |
| A wallet on Sepolia | Open the [live app](https://cipherpoker.vercel.app), create a table, and invite a second wallet. Follow [How to play](docs/userflow.md). A full round takes about ten minutes. |
| A terminal | Run it locally in four commands, see [How to run](#how-to-run). |

## Contents

- [What is this?](#what-is-this) · [A round in 60 seconds](#a-round-in-60-seconds) · [Who can see what](#who-can-see-what) · [Glossary](#plain-language-glossary)
- [The problem](#the-problem) · [Why FHE, not ZK](#why-fhe-not-zk) · [Solution and architecture](#solution-and-architecture)
- [Tech stack](#tech-stack) · [How to run](#how-to-run) · [Project layout](#project-layout) · [Status and limits](#status-and-limits)

---

## What is this?

Online poker has a trust problem: somebody, usually a server or a dealer, sees every card. You have to trust that they are not peeking, not dealing themselves good hands and not lying about the result.

CipherPoker removes that somebody. The game runs as a smart contract on Ethereum, and the cards are **encrypted** from the moment they are drawn. Thanks to FHE, the contract can still do everything poker needs (draw random cards, make sure none repeat, rank each hand, compare two hands) **without ever decrypting a card**. When the round ends, only one value is decrypted: *player one wins*, *player two wins*, or *draw*.

**Who is this for?**

- **Players and curious visitors:** watch a finished round without a wallet, or play one yourself with two Sepolia wallets.
- **Developers:** a worked example of a contract that computes on private shared state with Zama's FHEVM, including the awkward parts (drawing without replacement, public decryption with proofs, phase timeouts). See [Solution and architecture](#solution-and-architecture) and [How to run](#how-to-run).
- **Judges and reviewers:** [Why FHE, not ZK](#why-fhe-not-zk) explains the design choice, and [Status and limits](#status-and-limits) is explicit about what is and is not verified.

## A round in 60 seconds

1. **Sit down.** Alice connects a wallet and creates a table. Bob joins it. The factory contract deploys a fresh game contract just for the two of them. No money is involved.
2. **Deal.** Either player clicks *Deal the cards*. For each of the ten cards the contract draws a random card under encryption. Zama's network is asked one yes/no question: was that draw valid and not a duplicate? A duplicate is thrown away and redrawn. Only that single bit is ever decrypted. A full deal is about 20 transactions and takes a few minutes.
3. **Look at your own cards.** Each player signs a message in their wallet and decrypts *their own* five cards. Alice sees her hand, Bob sees his, and each player's opponent seat stays sealed. Same chain, same contract, two different views.

<p align="center"><img src="docs/img/private-hands.jpg" alt="Split screen: Alice's screen shows her five cards face up and Bob's sealed; Bob's screen shows his own cards being decrypted while Alice's stay sealed" width="860"></p>

4. **Showdown.** Anyone clicks *Score hands & settle*. The contract scores both hands on ciphertext and compares the two encrypted scores. Only the resulting winner is decrypted, and the contract accepts it only with a valid proof from Zama's network, so a relayer cannot lie about it.
5. **Result.** *Player One wins* (or Two, or a draw), settled on-chain. The loser's cards, and the winner's cards as seen by the loser, were never revealed. Every step is a real Sepolia transaction with an Etherscan link in the UI.

<p align="center"><img src="docs/img/result.jpg" alt="Both screens after settlement: Player One wins, each player sees only their own cards face up" width="860"></p>

If a player disappears, nobody is stuck: every phase has a 15-minute deadline and anyone can expire a stalled one.

### Who can see what

| | Who can see it |
|---|---|
| Your five cards | Only you (decrypted with a wallet-signed request) |
| Your opponent's cards | Nobody, ever |
| The deck | Nobody. A plaintext deck never exists, anywhere |
| Hand scores | Only the hand's owner (optional) |
| The outcome (player one / player two / draw) | Everyone, with a proof the contract verifies |

### Plain-language glossary

| Term | Meaning here |
|---|---|
| **FHE** (fully homomorphic encryption) | Encryption you can compute on. The contract adds, compares and selects on encrypted values and gets an encrypted answer, without ever seeing the inputs. |
| **Ciphertext handle** | The encrypted value as the chain sees it: a 32-byte identifier. The ticker on the landing page shows real ones. |
| **Zama KMS / relayer** | Zama's network that holds the decryption key in a threshold setup. It decrypts only what the contract has explicitly allowed, and returns a signed proof. |
| **User decrypt** | A player signs an EIP-712 message to read *their own* cards. Nobody else is granted access. |
| **Public decrypt** | Used for exactly two values: the "valid draw" bit during dealing and the final outcome. The contract verifies the proof before acting. |
| **Sepolia** | An Ethereum test network. Its ETH is free and has no value. |

---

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

## Tech stack

| Layer | Technology |
|---|---|
| Contracts | Solidity with Zama FHEVM, Hardhat 2, ethers; a TypeScript plaintext reference evaluator as the test oracle |
| Frontend | Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4 |
| Wallet and chain | wagmi v3, viem, TanStack Query (injected wallets, Sepolia only) |
| Encryption | `@zama-fhe/sdk` and `@zama-fhe/react-sdk` (user decrypt via EIP-712, public decrypt with KMS proofs) |
| Hosting | Vercel (frontend), Ethereum Sepolia (contracts) |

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

Open the [live app](https://cipherpoker.vercel.app) (or your local one), connect a wallet on Sepolia, and follow [`docs/userflow.md`](docs/userflow.md): create a table with one wallet, join with another, deal, reveal each hand privately, then score and settle. No wallet? Open `/table/9` or `/table/3` to watch finished rounds as a spectator.

### Deploy the frontend

The app is a standard Next.js project, so it deploys to Vercel as is. Set the project's **Root Directory** to `web`, add the optional `NEXT_PUBLIC_*` variables above (a dedicated Sepolia RPC is strongly recommended), and deploy. The live app runs this way.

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
docs/              PRD, architecture, how to play (userflow), demo video script
```

## Status and limits

- **v0.1, testnet only.** One round per game contract; start a new table to play again. Repeat rounds and match history are not built.
- **Verified:**
  - Local contract tests (25 passing).
  - Full two-wallet rounds on Sepolia, both through the contract tests and by driving the real UI on the deployed site: create, join, deal ten cards, private reveal by each player, encrypted showdown and verified settlement.
  - The phase-timeout path: an expired phase aborts the round with no winner.
  - Joining from the table page, and recovery from public-RPC lag and relayer 503s during a deal.
- **Not yet verified:** behaviour with a real browser-extension wallet's popups and rejections (test runs used a scripted EIP-1193 wallet), the draw (tie) result screen, and cancelling or expiring an open table from the lobby.
- **Known rough edges:** the deal is slow by design (about 20 transactions, minutes of relayer round trips), and the free public Sepolia RPC rate-limits, so set `NEXT_PUBLIC_SEPOLIA_RPC_URL` for anything beyond a quick look.
- **Not audited.** The FHEVM randomness assumptions, per-card retry cost and the evaluator's gas/HCU profile still need a security and performance review before any production use.

## Documentation

| Doc | What it is |
|---|---|
| [`docs/userflow.md`](docs/userflow.md) | How to play, every screen and state, timeouts and troubleshooting |
| [`docs/demo.md`](docs/demo.md) | Voiceover script for the 3-minute demo video |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Contract design, ACL model and risks |
| [`docs/PRD.md`](docs/PRD.md) | Product requirements |
| [`web/README.md`](web/README.md) | Frontend config, SDK mapping and what was tested |

## License

Contracts carry the `BSD-3-Clause-Clear` SPDX identifier. Add a top-level `LICENSE` file before publishing.

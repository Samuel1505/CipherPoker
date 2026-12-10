# CipherPoker: demo and user flow

A walkthrough of one complete round, from opening the site to a verified winner. Use it as a demo script or as a manual test plan.

CipherPoker is a two-player, one-round, five-card poker showdown on Ethereum Sepolia. Cards are dealt and compared under Zama FHE. Nobody sees a hand except its owner, and only the final outcome (player one, player two, or draw) is revealed, with a proof the contract verifies. There is no wagering and no real funds.

## Before you start

| You need | Notes |
|---|---|
| Two Sepolia wallets | One per player, in two separate browser profiles (or one normal and one private window with the wallet extension enabled). Fund each with about 0.05 to 0.1 Sepolia ETH; a full round is roughly 25 transactions. |
| The app running | `cd web && npm install && npm run dev`, then open http://localhost:3000. |
| A reliable RPC (recommended) | Set `NEXT_PUBLIC_SEPOLIA_RPC_URL` in `web/.env.local` to a dedicated provider. The free public RPC rate-limits and can lag. |
| About 10 minutes | The deal is the slow part (see "Timing"). |

Call the two players **Alice** (creates the table, becomes Player One) and **Bob** (joins, becomes Player Two).

## The flow at a glance

```
Landing → Lobby → Create table (Alice) → Join (Bob) → Deal (either) →
Reveal my hand (each, privately) → Score hands & settle → Verified result
```

## Step by step

### 1. Landing page (`/`)

**See:** full-screen hero over the cantina painting, the "Where every card stays encrypted" tagline, floating face-up and sealed cards, a ticker of ciphertext handles along the top and bottom.

**Say:** the ticker handles are real: they come from recent on-chain deal and showdown events. Scroll to show *How it works*, *The fairness model* and *Why FHE*.

**Do:** click **Take a seat**.

### 2. Lobby (`/lobby`): connect a wallet

**Do (Alice):** click **Connect wallet** (top right). If the wallet is on another network, a **Switch to Sepolia** button appears; use it. The app is Sepolia-only.

**See:** your short address in the header, the *Create a table* and *Open a table* panels, and a list of existing tables with their state, creator, invitee and age.

### 3. Create a table (Alice)

**Do:**
1. Leave the invite field empty to open the table to anyone, or paste Bob's address to make it invite-only.
2. Click **Create table** and confirm in the wallet.

**See:** "Waiting for confirmation…", then "Confirmed." with a link to the transaction. The new table appears in the list as **Open**.

*(1 wallet confirmation.)*

### 4. Join the table (Bob)

Bob can join two ways:

- **From the lobby:** connect, find the table in the list, click **Join**.
- **From the table page:** open `/table/<id>` and click **Join this table**. This is the link Alice would share.

**See:** the table flips to **Ready**. The factory deploys a fresh game contract for these two players, and the table page switches from "waiting for an opponent" to the felt table showing **Ready to deal**. Both players click **Go to table** (or open `/table/<id>`).

*(1 wallet confirmation for Bob.)*

Anyone else can open the same page without a wallet and watch as a spectator; they see everything except the cards.

### 5. The table

**See:** an oval felt table in the style of the painting. Two seats (Player One, Player Two), five empty card slots each, a phase bar showing **Ready to deal**, deal progress `0 / 10`, and a countdown once a phase has a deadline. Your own seat is at the bottom and tagged **YOU**.

### 6. Deal (either player)

**Do:** click **Deal the cards**. The button drives the whole deal on its own.

**What happens under the hood, per card:**
1. `startDeal()` draws a random card entirely under encryption (wallet confirmation).
2. The app asks the Zama relayer to publicly decrypt only one bit: "was that draw valid (in range and not a duplicate)?" This takes a few seconds to a few tens of seconds.
3. `finalizeDeal(...)` submits the proof, and the contract checks the signature (wallet confirmation).

**See:** sealed cards slide onto the table one by one and the progress pips fill (`3 / 10`, `4 / 10`...). Status text explains each step ("Drawing under encryption…", "Waiting for the Zama relayer…", "Submitting the proof…").

**Re-shuffling is normal.** A rejected draw (a duplicate) shows "re-shuffling…" and the app retries by itself. After it, the counter notes how many times it re-shuffled.

**Pause and resume:** **Pause after this card** stops cleanly. Clicking **Resume dealing** (or reloading the page) continues from where the contract is. Either player can resume.

*(About 20 wallet confirmations in total for the 10 cards, more if draws are rejected.)*

**Say:** at no point does a plaintext deck exist. The chain only ever learns "valid or not".

### 7. Reveal my hand (each player, privately)

**See:** after card 10, the phase becomes **Dealt**, all ten cards are sealed, and two buttons appear: **Reveal my hand** and **Score hands & settle**.

**Do (Alice, then Bob, each on their own screen):** click **Reveal my hand** and sign the EIP-712 message in the wallet. This message authorizes decryption of that player's own five cards only.

**See:** Alice's five cards flip face-up on Alice's screen. Bob's screen shows Bob's cards face-up. **Each player's opponent seat stays sealed**, which is the key demo moment: put the two screens side by side.

The signature is cached, so reloading the page reveals your hand again without a new popup.

*(1 signature per player, no gas.)*

### 8. Score and settle

**Do (either player):** click **Score hands & settle**.

**What happens:**
1. `evaluateHand(PlayerOne)` and `evaluateHand(PlayerTwo)`: the contract scores each hand on ciphertext (two wallet confirmations; either player may submit both).
2. The two encrypted scores are compared, producing one encrypted outcome (player one, player two, or draw).
3. The app public-decrypts only that outcome and calls `finalizeShowdown(...)`, which the contract accepts only with a valid KMS proof (one wallet confirmation).

**See:** "Scoring player one's hand under encryption…", then "Both hands are scored…", then a **PLAYER ONE WINS** (or **PLAYER TWO WINS** / **DRAW**) banner. The winning seat glows, and the phase reads **Settled**. Nothing is shown as a result until the chain confirms it.

*(3 wallet confirmations.)*

### 9. After the result

- The footer panel says the outcome was verified on-chain and that opponent cards were never revealed.
- A player who wants to know their hand category can click **Decrypt my hand score** (for example "One pair"). This is a private decryption, visible only to that player.
- **Transactions this session** at the bottom lists every transaction with an Etherscan link.
- Each game contract supports **one round**. To play again, create a new table from the lobby. Repeat rounds and match history are out of scope for v0.1.

## Timeouts and failure states

Every phase has a **15-minute** deadline, shown as a countdown in the phase bar.

| Situation | What the UI shows | What to do |
|---|---|---|
| A player stalls and the deadline passes | A red **"This phase has timed out"** banner with **Expire phase** | Anyone (even a spectator with a wallet) clicks **Expire phase**. |
| Expired during the draw validation step | The round gets one more 15-minute window to retry | Click **Resume dealing**. |
| Expired in any other phase | **ROUND ABORTED · NO WINNER** | Start a new table. |
| An open table nobody joins | After 24 hours the lobby shows **Expire** | Anyone can expire it. The creator can **Cancel** it at any time while it is open. |
| Wrong network | A **Switch to Sepolia** prompt | Click it. |
| Rejected signature or transaction | A red message such as "You rejected the request in your wallet." | Click the action again. |

## Timing

Based on a full test round on Sepolia:

- Create and join: about 30 seconds each.
- Deal: roughly 5 to 6 minutes for 10 cards (each card is two transactions plus a relayer round trip of 10 to 30 seconds).
- Reveal: a few seconds per player after signing.
- Score and settle: about 1 minute.

If you only have a few minutes, use a pre-dealt table (below) for the reveal and showdown, and show the deal live only briefly.

## Demo without wallets or waiting (spectator fallback)

No wallet is needed to look at a finished game. Both of these are settled rounds on Sepolia, open them as a spectator:

- `/table/3`: a round played through this UI. Player One won; both hands are sealed for spectators.
- `/table/0xE8FB42BcA22d16077352D8Ce4a324cf46c07E9a1`: the earlier deal v8 test instance (opened by game address).

Good for showing the felt table, the **Settled** state and the verified-result copy without any transactions. Table `/table/2` shows the **Aborted** state.

## Talking points

- **What is hidden:** every card, for everyone except its owner; the full hands; the scores. **What is revealed:** one value, the winner, plus a proof.
- **Why FHE:** the contract computes on cards it cannot read (draw, de-duplicate, score, compare). No server holds the deck and there is no trusted dealer.
- **Why so many transactions:** the deal needs two per card (a private draw, then a verified finalize). That is the price of the contract never learning a card.
- **Fairness:** timeouts mean a player cannot freeze the game; anyone can expire a stalled phase.
- **Scope:** testnet only, no wagering or funds, one round per game contract.

## Contracts (Sepolia, chain id 11155111)

| | Address |
|---|---|
| Table factory v5 | `0xbEa5ff3943D6BE46A15268b122a29e15eB14b217` |
| Game (deal v8) | deployed by the factory for each table, found under `getTable(id).gameAddress` or on the table page |

## Troubleshooting

- **"Missing or invalid parameters" or a 503 in the console:** the public RPC or relayer lagged. The app retries by itself for up to about a minute; if it still stops, click **Resume dealing** or the failed action again. A dedicated RPC (`NEXT_PUBLIC_SEPOLIA_RPC_URL`) avoids most of this.
- **"Public decryption failed":** transient relayer error. The app retries; resume if it gives up.
- **Cards will not reveal:** make sure you are on the seat's own wallet. A non-player wallet cannot decrypt any card by design.
- **Wallet shows "Reconnecting…" after a reload:** wait a second; it restores the previous connection.
- **Stuck dealing and the countdown is under a few minutes:** keep going; if it hits zero, use **Expire phase**, then start a new table.

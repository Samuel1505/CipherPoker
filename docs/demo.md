# CipherPoker: demo video script

A shot-by-shot script for a 3 to 4 minute demo video. For the full rules and every UI state, see [`userflow.md`](userflow.md).

**Pitch in one line:** poker where the contract deals, scores and compares hands it can never read, and the only thing revealed is the winner.

## Before you record

| Item | Setup |
|---|---|
| Two wallets | Alice and Bob, funded with about 0.1 Sepolia ETH each. Use two browser profiles, placed side by side (Alice left, Bob right). |
| RPC | Set `NEXT_PUBLIC_SEPOLIA_RPC_URL` in `web/.env.local` to a dedicated provider so the deal does not stall. |
| App | `cd web && npm run build && npm start`, then open http://localhost:3000. Use the production build, it is smoother than dev. |
| Screen | 1920x1080, browser zoom 100%, hide bookmarks and extensions, do not disturb on. |
| Spare table | Have one already-dealt table ready (see "Pre-record the slow part"). |

### Pre-record the slow part

A live deal takes 5 to 6 minutes (about 20 transactions). Do not record it in real time. Two options:

1. **Record the deal separately** and speed it up 8x in the edit, with the on-screen status text still readable.
2. **Deal off camera**, then record from "Reveal my hand" onward on that table. Cut in a 10 second sped-up clip of the dealing for context.

Either way, say in the voiceover that the deal takes a few minutes because every card costs two transactions.

## Script

Times are targets for the final cut. **SAY** is voiceover, **DO** is what you do on screen.

### 1. Hook (0:00 to 0:15), landing page

**SHOW:** the hero, slow scroll down to the ticker.

**SAY:** "Online poker has a trust problem. Someone, a server or a dealer, sees every card. CipherPoker removes that someone. The deck is dealt and the hands are compared entirely under encryption, on Ethereum."

**DO:** point at the ticker. **SAY:** "These strings are real ciphertext handles from recent games. Nobody, including the contract, can read what's inside."

### 2. Why not just ZK (0:15 to 0:35), landing page, "Why FHE" section

**DO:** scroll to *Why FHE*.

**SAY:** "A zero-knowledge proof can show a hand is valid, but the data still has to live somewhere in the clear. With fully homomorphic encryption, the contract itself computes on encrypted cards: it draws, removes duplicates, scores and compares, without ever decrypting. We use Zama's FHE for this."

### 3. Create and join (0:35 to 1:05), lobby

**DO (Alice):** click **Take a seat**, **Connect wallet**, then **Create table**. Confirm in the wallet.

**SAY:** "Alice opens a table. It's a single transaction."

**DO (Bob, right screen):** connect, find the table in the list, click **Join**.

**SAY:** "Bob joins. The factory deploys a fresh game contract just for these two players. No funds, no wagering, it's a pure showdown."

**DO:** both click **Go to table**. Hold on the felt table for two seconds.

### 4. The deal (1:05 to 1:45), table page

**DO (Alice):** click **Deal the cards**. Show the first two or three cards, then cut to the sped-up clip.

**SAY:** "For each card the contract draws a random value under encryption. The app then asks the Zama network one yes or no question: was that draw valid and not a duplicate? Only that single bit is decrypted. If it's a duplicate, the app re-shuffles on its own."

**DO:** point at the status text ("Drawing under encryption…", "Waiting for the Zama relayer…") and the progress pips.

**SAY:** "Ten cards, about twenty transactions. That's the cost of a contract that never learns a card."

### 5. The key moment: private hands (1:45 to 2:30), split screen

**DO:** with both screens visible and all cards sealed, click **Reveal my hand** on Alice's side and sign the message. Then do the same on Bob's side.

**SAY:** "Now each player decrypts their own hand with a signed request. Alice sees her five cards. Bob sees his. Look at the other seat on each screen: still sealed."

**DO:** slowly pan between the two screens. Pause on each opponent's sealed cards for a beat.

**SAY:** "Same chain, same contract, same cards on the table. Two different views. Only the owner can decrypt."

### 6. Showdown (2:30 to 3:15), either screen

**DO:** click **Score hands & settle**. Show the status text as it progresses.

**SAY:** "The contract scores both hands on ciphertext, then compares the two encrypted scores. The result is one encrypted value: player one, player two, or draw. Only that value is decrypted, and the contract accepts it only with a proof from Zama's network. A relayer can't lie about the winner."

**DO:** the winner banner appears. Hold for three seconds. Click **Decrypt my hand score** on the winner's screen to show, for example, "One pair".

**SAY:** "Player One wins. Notice what was never revealed: the loser's cards, the winner's cards to the loser, and the full deck."

### 7. Proof and close (3:15 to 3:40)

**DO:** scroll to **Transactions this session**, click one Etherscan link and show the real transaction. Then back to the landing page.

**SAY:** "Every step is a real Sepolia transaction. Timeouts mean nobody can freeze the game, anyone can expire a stalled phase. CipherPoker is live on testnet today. Cards stay encrypted, the winner is verified."

**END CARD:** project name, tagline, GitHub URL.

## Shot list (cheat sheet)

| # | Screen | Hold on | Length |
|---|---|---|---|
| 1 | Landing hero and ticker | Ciphertext handles | 15s |
| 2 | Landing, Why FHE | Section heading | 20s |
| 3 | Lobby then table | Ready to deal | 30s |
| 4 | Table, dealing (sped up) | Progress pips, status text | 40s |
| 5 | Split screen, both reveals | The two sealed opponent seats | 45s |
| 6 | Table, showdown | Winner banner | 45s |
| 7 | Etherscan, end card | Transaction link | 25s |

## If something goes wrong on camera

| Problem | Fix |
|---|---|
| Deal stalls on a relayer or RPC error | The app retries for about a minute. If it stops, click **Resume dealing**, and cut the pause in the edit. |
| A card re-shuffles | Keep it in. Say: "A duplicate was drawn, so the contract rejected it and drew again." It shows the system works. |
| Wallet popup hidden behind the window | Keep the wallet extension pinned and visible before recording. |
| Out of time or funds | Open a finished table as a spectator, `/table/3`, to show the settled state without wallets. |
| Phase timer runs out | Click **Expire phase**, then create a new table. |

## Voiceover tips

- Keep to the privacy story: what the contract can and cannot see. That's what makes this different from other onchain card games.
- Do not claim it handles real money or mainnet. It is a Sepolia testnet demo of one round.
- Say "encrypted" and "decrypted only for the owner", avoid "hidden" or "shuffled off-chain", which suggest a trusted party.
- Leave one second of silence after the winner banner appears.

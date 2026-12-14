# CipherPoker: 3-minute demo video script

Voiceover script for the demo video (**2:48 total**). The video shows one real, end-to-end round on Ethereum Sepolia, played through the live app at https://cipherpoker.vercel.app with two wallets (Alice and Bob) side by side. For the full rules and every UI state, see [`userflow.md`](userflow.md).

**One-line pitch:** poker where the contract deals, scores and compares hands it can never read, and the only thing revealed is the winner.

## How to record your voice

1. Play the silent video (`cipherpoker-demo-silent.mp4`) while you read, or read along with the timestamps below.
2. Read each block **inside its time window**. The words are written to fit with room to breathe, so speak at a relaxed pace and let the pauses happen. Do not rush to fill the time.
3. Record **one continuous file** (m4a, wav or mp3) in a quiet room, mic about a hand's width from your mouth. Leave about one second of silence at the start.
4. If a line goes wrong, pause two seconds and re-read the whole block. Mistakes are easy to cut out.
5. Send the file back and it gets mixed over the video (loudness-normalised, silence padded to the end of the video).

If you would rather record scene by scene, name the files `01.wav` to `08.wav`. Each scene's start time is in the table.

## The script

Total about 320 words. Times are when each scene begins in the video.

### 1. Hook · 0:00 to 0:24 · landing page

*On screen: the hero, then a slow scroll through "How it works" and "Compute on sealed cards".*

> Poker has a trust problem. Somewhere, a server or a dealer sees every card, and you just have to trust that they're not peeking.
>
> CipherPoker removes that someone. It's a two-player poker showdown on Ethereum, where the cards stay encrypted, even from the contract that deals them.

### 2. Create a table · 0:24 to 0:41 · lobby

*On screen: Take a seat, connect wallet, Create table (the click lands at about 0:31).*

> Alice connects her wallet and creates a table. One transaction. There's no money in this game, it's a pure showdown, so all that's at stake is who has the better hand.

### 3. Bob joins · 0:41 to 0:52 · split screen

*On screen: Alice's and Bob's screens side by side. Bob clicks Join this table at about 0:45.*

> Bob joins from the table link. The factory contract then deploys a fresh game contract, just for the two of them.

### 4. The deal · 0:52 to 1:36 · split screen, sped up 8x

*On screen: Alice clicks Deal the cards at about 0:53. Cards slide on, the progress bar fills, "re-shuffling" appears at least once.*

> Now the deal. For every card, the contract draws a random value under encryption. It can't see it, and neither can anyone else.
>
> The only thing we ask Zama's decryption network is one yes-or-no question: was that draw valid, and not a duplicate? If it was a duplicate, the app simply re-shuffles.
>
> Ten cards take about twenty transactions, and around six minutes live, so we've sped this part up eight times. That's the price of a contract that never learns a card.

### 5. Private hands · 1:36 to 2:02 · split screen (the key moment)

*On screen: Alice clicks Reveal my hand at about 1:38 and her five cards flip. Bob clicks at about 1:47 and his flip. Each screen keeps the opponent's cards sealed.*

> Now the key moment. Each player signs a request to decrypt their own hand, and only their own.
>
> Alice sees her five cards. Bob sees his. Now look at the opponent's seat on each screen. Still sealed.
>
> Same chain, same contract, same table. Two completely different views.

### 6. Showdown · 2:02 to 2:28 · split screen

*On screen: Alice clicks Score hands and settle at about 2:03. Status text: scoring player one, scoring player two, both scored, reveal the result.*

> Showdown. The contract scores both hands on ciphertext, then compares the two encrypted scores.
>
> The result is a single encrypted value: player one, player two, or a draw. Only that value is decrypted, and the contract accepts it only with a proof from the Zama network.

### 7. Result · 2:28 to 2:40 · split screen

*On screen: the "Player One wins" banner and the winner's glow, held for several seconds.*

> Player One wins. And notice what was never revealed: the loser's cards, and the full deck.

### 8. Close · 2:40 to 2:48 · end card

*On screen: CipherPoker logo, tagline, live URL.*

> CipherPoker. Where every card stays encrypted. Try it live on Sepolia.

## Delivery tips

- **Tone:** calm and confident, like explaining something clever to a friend. Not a sales pitch.
- **Pause** for a full second after "Still sealed." and after "Player One wins." The picture is doing the work.
- **Say "encrypted"**, not "hidden". Say "decrypts their own hand", not "reveals". The difference is the whole point.
- **Pronunciation:** "Zama" is ZAH-muh. "Sepolia" is seh-POH-lee-uh. "Ethereum" is ee-THEER-ee-um.
- Keep it to testnet. This is a Sepolia demo of one round, not a real-money game.

## What the video shows (for reference)

| Time | Scene | Real-time length |
|---|---|---|
| 0:00 | Landing page | 24 s |
| 0:24 | Lobby: connect, create table | 17 s of footage, 33 s real |
| 0:41 | Bob joins | 11 s of footage, 27 s real |
| 0:52 | Deal, 10 cards, 8x speed | 44 s of footage, about 6 min real |
| 1:36 | Both players decrypt their own hands | 26 s |
| 2:02 | Score and settle, about 1.8x speed | 26 s of footage, 46 s real |
| 2:28 | Result held on screen | 12 s |
| 2:40 | End card | 8 s |

Every transaction in the video is real and was made on Sepolia from the live site. Wallet approval popups are not shown, because the recording drives two test wallets programmatically, so the video does not display the signing prompts a player would see in MetaMask.

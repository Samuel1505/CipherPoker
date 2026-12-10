# CipherPoker web

Next.js 16 (App Router, Cache Components) frontend for the CipherPoker contracts on Ethereum Sepolia.

```sh
npm install
npm run dev      # http://localhost:3000
npm run lint && npm run build
```

## Configuration

Only `NEXT_PUBLIC_*` values are used; there are no secrets in the frontend.

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_FACTORY_ADDRESS` | factory v5 `0xbEa5…b217` | Table factory to use |
| `NEXT_PUBLIC_SEPOLIA_RPC_URL` | publicnode Sepolia | RPC for reads and the Zama SDK |

Addresses, enums and chain config live in [lib/contracts.ts](lib/contracts.ts). ABIs in `lib/abi/` are copies of the Hardhat artifacts (`npx hardhat compile` in `../smartcontract`); re-copy them after any contract change.

The landing-page ticker shows real ciphertext handles from recent `DealValidationRequested` / `ShowdownRevealRequested` events (falls back to decorative handles if the read fails).

## Layout

- `app/page.tsx`: landing page. `app/(app)/`: wallet-aware routes (`/lobby`, `/table/[ref]`) wrapped in wagmi + Zama providers.
- `hooks/`: all chain logic (`useTables`, `useResolvedGame`, `useGame`, `useDeal`, `useMyCards`, `useShowdown`, `useTx`). `components/`: presentation only.
- `/table/[ref]` takes a factory table id (`/table/1`) or a game contract address.

## How the game flow maps to the SDK

- Deal: `startDeal()` → `sdk.decryption.decryptPublicValues([validityHandle])` → `finalizeDeal(abiEncodedClearValues, decryptionProof)`, looped until 10 cards; `DealRejected` is retried silently.
- My cards: `sdk.permits.grantPermit([game])` (EIP-712) → `getMyPrivateCard(i)` → `sdk.decryption.decryptValues`. The opponent's cards are never requested.
- Showdown: `evaluateHand(owner)` ×2 → public-decrypt the outcome → `finalizeShowdown`. Nothing is shown as a result until the contract is `Settled`.
- Table list: enumerates `1..nextTableId-1` with one multicall of `getTable(id)` instead of scanning events, because public RPCs cap `getLogs` ranges.

## Tested / not tested

Verified end to end on Sepolia with two funded wallets, driving the real UI in headless Chromium (wallets were simulated in the test harness, which signs in Node; no keys touch the frontend): create table, join (lobby button and the Join button on the table page), the full 10-card deal loop (including resuming an interrupted deal), EIP-712 permit + user-decrypt of each player's own five cards, `evaluateHand` for both hands, public-decrypt of the outcome and `finalizeShowdown`, and the expire-phase flow (timed-out banner, `expirePhase()`, aborted screen). The UI showed the same winner the contract settled on, and the opponent's cards stayed sealed.

Also verified: lint, production build, landing/lobby/table at 1440 px and 390 px; the Zama SDK (WASM + relayer) runs in the browser.

Not verified: a real browser-extension wallet (rejection and popup behaviour), cancel/expire-table in the lobby, and the draw/tie result screen.

Public RPCs are load-balanced and rate-limited, so reads right after a receipt can hit a node that has not seen the block, and the relayer can 503. The hooks pin reads to the latest receipt's block and retry such transient failures (`lib/chain.ts`). For heavier use, set `NEXT_PUBLIC_SEPOLIA_RPC_URL` to a dedicated provider.

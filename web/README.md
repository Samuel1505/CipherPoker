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

Verified: lint, production build, landing/lobby/table render at 1440 px and 390 px; lobby and table read live Sepolia state; the Zama SDK public-decrypt (WASM + relayer) works from a real browser against a real handle and matches the on-chain winner.

Not verified (needs two funded Sepolia wallets): the write flows (create/join/cancel/expire, deal loop, finalize, showdown), EIP-712 user decryption of own cards, and the expire/abort UI.

import type { Address } from "viem";
import { sepolia } from "viem/chains";

export const CHAIN = sepolia;
export const CHAIN_ID = sepolia.id; // 11155111

/** Factory v5 on Sepolia. Override with NEXT_PUBLIC_FACTORY_ADDRESS. */
export const FACTORY_ADDRESS = (process.env.NEXT_PUBLIC_FACTORY_ADDRESS ??
  "0xbEa5ff3943D6BE46A15268b122a29e15eB14b217") as Address;

/** Deal v8 test instance deployed directly (not through the factory). */
export const DEAL_TEST_INSTANCE = "0xE8FB42BcA22d16077352D8Ce4a324cf46c07E9a1" as Address;

/** Block to start scanning factory logs from, to keep getLogs cheap. Override if you redeploy. */
export const FACTORY_FROM_BLOCK = BigInt(process.env.NEXT_PUBLIC_FACTORY_FROM_BLOCK ?? "0");

export const SEPOLIA_RPC_URL = process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL ?? "https://ethereum-sepolia-rpc.publicnode.com";

export const OPEN_TABLE_TTL_SECONDS = 24 * 60 * 60;
export const PHASE_TIMEOUT_SECONDS = 15 * 60;
export const CARDS_TO_DEAL = 10;

export enum TableState {
  Open = 0,
  Ready = 1,
  Cancelled = 2,
  Expired = 3,
}

export enum Phase {
  Ready = 0,
  AwaitingValidation = 1,
  RetryRequired = 2,
  Dealt = 3,
  AwaitingShowdown = 4,
  Settled = 5,
  Aborted = 6,
  Dealing = 7,
}

export const PHASE_LABEL: Record<Phase, string> = {
  [Phase.Ready]: "Ready to deal",
  [Phase.AwaitingValidation]: "Validating draw",
  [Phase.RetryRequired]: "Re-shuffling",
  [Phase.Dealing]: "Dealing",
  [Phase.Dealt]: "Dealt",
  [Phase.AwaitingShowdown]: "Awaiting showdown",
  [Phase.Settled]: "Settled",
  [Phase.Aborted]: "Aborted",
};

export const explorerTx = (hash: string) => `https://sepolia.etherscan.io/tx/${hash}`;
export const explorerAddress = (a: string) => `https://sepolia.etherscan.io/address/${a}`;

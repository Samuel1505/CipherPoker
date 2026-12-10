"use client";
import { useReadContract } from "wagmi";
import { isAddress, type Address } from "viem";
import { tableFactoryAbi } from "@/lib/abi/factory";
import { CHAIN_ID, FACTORY_ADDRESS, TableState } from "@/lib/contracts";
import type { TableInfo } from "./useTables";

export type Resolved =
  | { kind: "invalid" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "table-not-ready"; table: TableInfo }
  | { kind: "game"; gameAddress: Address; table?: TableInfo };

/** A route ref is either a factory table id (e.g. "3") or a game contract address. */
export function useResolvedGame(ref: string): Resolved {
  const isId = /^\d+$/.test(ref) && BigInt(ref) > 0n;
  const isAddr = isAddress(ref);

  const t = useReadContract({
    address: FACTORY_ADDRESS,
    abi: tableFactoryAbi,
    functionName: "getTable",
    args: [isId ? BigInt(ref) : 1n],
    chainId: CHAIN_ID,
    query: { enabled: isId, refetchInterval: 8000 },
  });

  if (isAddr) return { kind: "game", gameAddress: ref as Address };
  if (!isId) return { kind: "invalid" };
  if (t.isLoading) return { kind: "loading" };
  if (t.error || !t.data) return { kind: "error", message: t.error ? t.error.message.split("\n")[0] : "Table not found." };

  const table: TableInfo = {
    id: BigInt(ref),
    creator: t.data.creator,
    invitedPlayer: t.data.invitedPlayer,
    opponent: t.data.opponent,
    gameAddress: t.data.gameAddress,
    createdAt: Number(t.data.createdAt),
    state: t.data.state as TableState,
  };
  if (table.state !== TableState.Ready) return { kind: "table-not-ready", table };
  return { kind: "game", gameAddress: table.gameAddress, table };
}

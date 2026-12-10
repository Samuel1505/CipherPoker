"use client";
import { useMemo } from "react";
import { useReadContract, useReadContracts } from "wagmi";
import type { Address } from "viem";
import { tableFactoryAbi } from "@/lib/abi/factory";
import { FACTORY_ADDRESS, CHAIN_ID, TableState } from "@/lib/contracts";

export interface TableInfo {
  id: bigint;
  creator: Address;
  invitedPlayer: Address;
  opponent: Address;
  gameAddress: Address;
  createdAt: number;
  state: TableState;
}

const MAX_TABLES = 40;

/**
 * Lists the most recent tables. Rather than scanning TableCreated/Joined/Cancelled/Expired logs
 * over an unbounded block range (public RPCs cap getLogs), this enumerates ids 1..nextTableId-1
 * with a single multicall of getTable(id); the struct already carries the final state.
 * Polls every 12 s.
 */
export function useTables() {
  const next = useReadContract({
    address: FACTORY_ADDRESS,
    abi: tableFactoryAbi,
    functionName: "nextTableId",
    chainId: CHAIN_ID,
    query: { refetchInterval: 12_000 },
  });

  const ids = useMemo(() => {
    const n = next.data ?? 1n;
    const out: bigint[] = [];
    for (let i = n - 1n; i >= 1n && out.length < MAX_TABLES; i--) out.push(i);
    return out;
  }, [next.data]);

  const rows = useReadContracts({
    contracts: ids.map((id) => ({
      address: FACTORY_ADDRESS,
      abi: tableFactoryAbi,
      functionName: "getTable" as const,
      args: [id] as const,
      chainId: CHAIN_ID,
    })),
    query: { enabled: ids.length > 0, refetchInterval: 12_000 },
  });

  const tables: TableInfo[] = useMemo(() => {
    const out: TableInfo[] = [];
    ids.forEach((id, i) => {
      const r = rows.data?.[i];
      if (r?.status === "success") {
        const t = r.result;
        out.push({
          id,
          creator: t.creator,
          invitedPlayer: t.invitedPlayer,
          opponent: t.opponent,
          gameAddress: t.gameAddress,
          createdAt: Number(t.createdAt),
          state: t.state as TableState,
        });
      }
    });
    return out;
  }, [ids, rows.data]);

  const refetch = () => {
    void next.refetch();
    void rows.refetch();
  };

  return {
    tables,
    isLoading: next.isLoading || (ids.length > 0 && rows.isLoading),
    error: next.error ?? rows.error ?? null,
    refetch,
  };
}

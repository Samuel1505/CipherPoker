"use client";
import { useCallback } from "react";
import { usePublicClient, useWriteContract } from "wagmi";
import type { Address, Hex, TransactionReceipt } from "viem";
import { dealAbi } from "@/lib/abi/deal";
import { CHAIN_ID } from "@/lib/contracts";
import { withRetry } from "@/lib/chain";

export type GameFn = "startDeal" | "finalizeDeal" | "evaluateHand" | "finalizeShowdown" | "expirePhase";

/** Sends one game transaction and waits for a successful receipt. Throws on revert. */
export function useGameWrite(game?: Address, onTx?: (label: string, hash: Hex) => void) {
  const pc = usePublicClient({ chainId: CHAIN_ID });
  const { writeContractAsync } = useWriteContract();
  return useCallback(
    async (functionName: GameFn, args: readonly unknown[] = []): Promise<TransactionReceipt> => {
      if (!game || !pc) throw new Error("Game not ready.");
      // Gas estimation runs against the RPC before the wallet prompt, and a lagging load-balanced node
      // answers "Missing or invalid parameters". Retry only those lag errors (otherTries: 1 means a
      // wallet rejection or a real revert surfaces immediately and never re-prompts).
      const hash = await withRetry(
        () =>
          writeContractAsync({
            address: game,
            abi: dealAbi,
            functionName,
            args,
            chainId: CHAIN_ID,
          } as Parameters<typeof writeContractAsync>[0]),
        { lagTries: 15, otherTries: 1 },
      );
      onTx?.(functionName, hash);
      // Load-balanced RPCs can throw while the tx is still propagating; the tx is already sent, so keep waiting.
      const receipt = await withRetry(() => pc.waitForTransactionReceipt({ hash }));
      if (receipt.status !== "success") throw new Error(`${functionName} reverted on-chain.`);
      return receipt;
    },
    [game, pc, writeContractAsync, onTx],
  );
}

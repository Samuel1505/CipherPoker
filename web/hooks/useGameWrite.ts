"use client";
import { useCallback } from "react";
import { usePublicClient, useWriteContract } from "wagmi";
import type { Address, Hex, TransactionReceipt } from "viem";
import { dealAbi } from "@/lib/abi/deal";
import { CHAIN_ID } from "@/lib/contracts";

export type GameFn = "startDeal" | "finalizeDeal" | "evaluateHand" | "finalizeShowdown" | "expirePhase";

/** Sends one game transaction and waits for a successful receipt. Throws on revert. */
export function useGameWrite(game?: Address, onTx?: (label: string, hash: Hex) => void) {
  const pc = usePublicClient({ chainId: CHAIN_ID });
  const { writeContractAsync } = useWriteContract();
  return useCallback(
    async (functionName: GameFn, args: readonly unknown[] = []): Promise<TransactionReceipt> => {
      if (!game || !pc) throw new Error("Game not ready.");
      const hash = await writeContractAsync({
        address: game,
        abi: dealAbi,
        functionName,
        args,
        chainId: CHAIN_ID,
      } as Parameters<typeof writeContractAsync>[0]);
      onTx?.(functionName, hash);
      const receipt = await pc.waitForTransactionReceipt({ hash });
      if (receipt.status !== "success") throw new Error(`${functionName} reverted on-chain.`);
      return receipt;
    },
    [game, pc, writeContractAsync, onTx],
  );
}

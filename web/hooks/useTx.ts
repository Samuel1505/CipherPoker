"use client";
import { useCallback, useState } from "react";
import { usePublicClient, useWriteContract } from "wagmi";
import type { Abi, Hex } from "viem";
import { describeError } from "@/lib/errors";
import { withRetry } from "@/lib/chain";

export type TxStatus = "idle" | "signing" | "pending" | "confirmed" | "failed";

export interface TxState {
  status: TxStatus;
  hash?: Hex;
  error?: string;
}

/**
 * Sends a contract write and waits for the receipt, exposing every stage.
 * `send` resolves with the receipt on success and rethrows on failure (state keeps the message).
 */
export function useTx() {
  const publicClient = usePublicClient();
  const { writeContractAsync } = useWriteContract();
  const [state, setState] = useState<TxState>({ status: "idle" });

  const send = useCallback(
    async (args: { address: `0x${string}`; abi: Abi; functionName: string; args?: readonly unknown[] }) => {
      setState({ status: "signing" });
      try {
        const hash = await writeContractAsync(args as Parameters<typeof writeContractAsync>[0]);
        setState({ status: "pending", hash });
        const receipt = await withRetry(() => publicClient!.waitForTransactionReceipt({ hash }));
        if (receipt.status !== "success") throw new Error("Transaction reverted on-chain.");
        setState({ status: "confirmed", hash });
        return receipt;
      } catch (e) {
        setState((s) => ({ status: "failed", hash: s.hash, error: describeError(e) }));
        throw e;
      }
    },
    [publicClient, writeContractAsync],
  );

  const reset = useCallback(() => setState({ status: "idle" }), []);
  return { ...state, send, reset, busy: state.status === "signing" || state.status === "pending" };
}

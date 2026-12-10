"use client";
import { useCallback, useState } from "react";
import { usePublicClient } from "wagmi";
import type { Address, Hex } from "viem";
import { useZamaSDK } from "@zama-fhe/react-sdk";
import { dealAbi } from "@/lib/abi/deal";
import { CHAIN_ID, Phase } from "@/lib/contracts";
import { describeError, describeStack } from "@/lib/errors";
import { withRetry } from "@/lib/chain";
import { useGameWrite } from "./useGameWrite";
import type { GameState } from "./useGame";

export type ShowdownStep = "idle" | "evaluating" | "awaiting-proof" | "finalizing" | "done";

/**
 * evaluateHand(owner) for each unevaluated hand (players only), then public-decrypt the encrypted
 * outcome and submit finalizeShowdown (anyone). The result is only shown once the chain settles.
 */
export function useShowdown(game: Address | undefined, onProgress: () => void, onTx?: (label: string, hash: Hex) => void) {
  const sdk = useZamaSDK();
  const pc = usePublicClient({ chainId: CHAIN_ID });
  const write = useGameWrite(game, onTx);
  const [state, setState] = useState<{ running: boolean; step: ShowdownStep; detail?: string; error?: string }>({
    running: false,
    step: "idle",
  });

  const run = useCallback(
    async (initial: GameState, isPlayer: boolean) => {
      if (!game || !pc) return;
      setState({ running: true, step: "evaluating" });
      try {
        const base = { address: game, abi: dealAbi } as const;
        let minBlock: bigint | undefined; // pin reads to our latest receipt (RPC nodes can lag)
        const read = () =>
          withRetry(async () => {
            const [phase, one, two] = await Promise.all([
              pc.readContract({ ...base, functionName: "phase", blockNumber: minBlock }),
              pc.readContract({ ...base, functionName: "hasEvaluated", args: [initial.playerOne], blockNumber: minBlock }),
              pc.readContract({ ...base, functionName: "hasEvaluated", args: [initial.playerTwo], blockNumber: minBlock }),
            ]);
            return { phase: phase as Phase, one, two };
          });

        let s = await read();
        if (s.phase === Phase.Dealt) {
          if (!isPlayer) throw new Error("Only the two players can evaluate hands.");
          for (const [owner, done, label] of [
            [initial.playerOne, s.one, "player one"],
            [initial.playerTwo, s.two, "player two"],
          ] as const) {
            if (done) continue;
            setState({ running: true, step: "evaluating", detail: `Scoring ${label}'s hand under encryption…` });
            minBlock = (await write("evaluateHand", [owner])).blockNumber;
            onProgress();
          }
          s = await read();
        }

        if (s.phase === Phase.AwaitingShowdown) {
          setState({ running: true, step: "awaiting-proof" });
          const handle = await withRetry(() => pc.readContract({ ...base, functionName: "getEncryptedShowdownOutcome", blockNumber: minBlock }));
          const proof = await withRetry(() => sdk.decryption.decryptPublicValues([handle]), { lagTries: 8, otherTries: 8, delayMs: 5000 });
          setState({ running: true, step: "finalizing" });
          await write("finalizeShowdown", [proof.abiEncodedClearValues, proof.decryptionProof]);
        }
        setState({ running: false, step: "done" });
      } catch (e) {
        console.error("[showdown] failed", describeStack(e));
        setState({ running: false, step: "idle", error: describeError(e) });
      } finally {
        onProgress();
      }
    },
    [game, pc, write, sdk, onProgress],
  );

  return { ...state, run };
}

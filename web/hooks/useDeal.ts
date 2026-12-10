"use client";
import { useCallback, useRef, useState } from "react";
import { usePublicClient } from "wagmi";
import { parseEventLogs, type Address, type Hex } from "viem";
import { useZamaSDK } from "@zama-fhe/react-sdk";
import { dealAbi } from "@/lib/abi/deal";
import { CARDS_TO_DEAL, CHAIN_ID, Phase } from "@/lib/contracts";
import { describeError } from "@/lib/errors";
import { useGameWrite } from "./useGameWrite";

export type DealStep = "idle" | "starting" | "awaiting-proof" | "finalizing" | "done";

export interface DealState {
  running: boolean;
  step: DealStep;
  /** Draws the contract rejected (duplicate / out of range) and we re-shuffled. */
  rejected: number;
  error?: string;
}

const DEALABLE = [Phase.Ready, Phase.Dealing, Phase.RetryRequired, Phase.AwaitingValidation];

/**
 * Drives the whole deal: startDeal → public-decrypt validity → finalizeDeal, repeated until
 * 10 cards are drawn. A rejected draw (DealRejected) is normal and simply retried.
 * Safe to re-run after an error: it resumes from whatever phase the contract is in.
 */
export function useDeal(game: Address | undefined, onProgress: () => void, onTx?: (label: string, hash: Hex) => void) {
  const sdk = useZamaSDK();
  const pc = usePublicClient({ chainId: CHAIN_ID });
  const write = useGameWrite(game, onTx);
  const [state, setState] = useState<DealState>({ running: false, step: "idle", rejected: 0 });
  const cancelled = useRef(false);

  const readProgress = useCallback(async () => {
    const base = { address: game!, abi: dealAbi } as const;
    const [phase, drawn] = await Promise.all([
      pc!.readContract({ ...base, functionName: "phase" }),
      pc!.readContract({ ...base, functionName: "drawnCardCount" }),
    ]);
    return { phase: phase as Phase, drawn: Number(drawn) };
  }, [game, pc]);

  const run = useCallback(async () => {
    if (!game || !pc) return;
    cancelled.current = false;
    let rejected = 0;
    setState({ running: true, step: "starting", rejected: 0 });
    try {
      for (let guard = 0; guard < 120 && !cancelled.current; guard++) {
        let s = await readProgress();
        if (s.drawn >= CARDS_TO_DEAL || !DEALABLE.includes(s.phase)) break;

        if (s.phase !== Phase.AwaitingValidation) {
          setState((x) => ({ ...x, step: "starting" }));
          try {
            await write("startDeal");
          } catch (e) {
            // The other player may have started the draw already; resume if so.
            s = await readProgress();
            if (s.phase !== Phase.AwaitingValidation) throw e;
          }
          onProgress();
        }
        if (cancelled.current) break;

        setState((x) => ({ ...x, step: "awaiting-proof" }));
        const handle = await pc.readContract({ address: game, abi: dealAbi, functionName: "getEncryptedDealValidity" });
        const proof = await sdk.decryption.decryptPublicValues([handle]);

        setState((x) => ({ ...x, step: "finalizing" }));
        try {
          const receipt = await write("finalizeDeal", [proof.abiEncodedClearValues, proof.decryptionProof]);
          if (parseEventLogs({ abi: dealAbi, logs: receipt.logs, eventName: "DealRejected" }).length > 0) {
            rejected++;
            setState((x) => ({ ...x, rejected }));
          }
        } catch (e) {
          // Someone else may have finalized this draw first.
          const after = await readProgress();
          if (after.phase === Phase.AwaitingValidation) throw e;
        }
        onProgress();
      }
      setState((x) => ({ ...x, running: false, step: "done" }));
    } catch (e) {
      setState((x) => ({ ...x, running: false, step: "idle", error: describeError(e) }));
    } finally {
      onProgress();
    }
  }, [game, pc, readProgress, write, sdk, onProgress]);

  const stop = useCallback(() => {
    cancelled.current = true;
  }, []);

  return { ...state, run, stop };
}

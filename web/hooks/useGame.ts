"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { usePublicClient, useWatchContractEvent } from "wagmi";
import type { Address } from "viem";
import { dealAbi } from "@/lib/abi/deal";
import { CHAIN_ID, Phase } from "@/lib/contracts";

export interface GameState {
  playerOne: Address;
  playerTwo: Address;
  phase: Phase;
  /** Unix seconds; 0 when the phase has no deadline. */
  phaseDeadline: number;
  drawnCardCount: number;
  dealAttempt: number;
  evaluated: { one: boolean; two: boolean };
  winner: Address;
  isDraw: boolean;
}

export const gameKey = (game?: Address) => ["cipherpoker", "game", game] as const;

/** Polls the game contract every 4 s and refetches immediately on any game event. */
export function useGame(game?: Address) {
  const pc = usePublicClient({ chainId: CHAIN_ID });
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: gameKey(game),
    enabled: !!game && !!pc,
    refetchInterval: 4000,
    queryFn: async (): Promise<GameState> => {
      const base = { address: game!, abi: dealAbi } as const;
      const [playerOne, playerTwo, phase, phaseDeadline, drawn, attempt, winner, isDraw] = await pc!.multicall({
        allowFailure: false,
        contracts: [
          { ...base, functionName: "playerOne" },
          { ...base, functionName: "playerTwo" },
          { ...base, functionName: "phase" },
          { ...base, functionName: "phaseDeadline" },
          { ...base, functionName: "drawnCardCount" },
          { ...base, functionName: "dealAttempt" },
          { ...base, functionName: "winner" },
          { ...base, functionName: "isDraw" },
        ],
      });
      const [one, two] = await pc!.multicall({
        allowFailure: false,
        contracts: [
          { ...base, functionName: "hasEvaluated", args: [playerOne] },
          { ...base, functionName: "hasEvaluated", args: [playerTwo] },
        ],
      });
      return {
        playerOne,
        playerTwo,
        phase: phase as Phase,
        phaseDeadline: Number(phaseDeadline),
        drawnCardCount: Number(drawn),
        dealAttempt: Number(attempt),
        evaluated: { one, two },
        winner,
        isDraw,
      };
    },
  });

  useWatchContractEvent({
    address: game,
    abi: dealAbi,
    chainId: CHAIN_ID,
    enabled: !!game,
    onLogs: () => void qc.invalidateQueries({ queryKey: gameKey(game) }),
  });

  return { game: query.data, isLoading: query.isLoading, error: query.error, refetch: query.refetch };
}

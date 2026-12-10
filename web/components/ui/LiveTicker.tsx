"use client";
import { useEffect, useState } from "react";
import { createPublicClient, http, parseAbiItem, type Address } from "viem";
import { sepolia } from "viem/chains";
import { FACTORY_ADDRESS, SEPOLIA_RPC_URL } from "@/lib/contracts";
import { tableFactoryAbi } from "@/lib/abi/factory";
import { withRetry } from "@/lib/chain";
import { Ticker } from "./Ticker";

const short = (h: string) => `${h.slice(0, 6)}…${h.slice(-5)}`;
const LOOKBACK_BLOCKS = 6000n;
const validityEvent = parseAbiItem("event DealValidationRequested(uint256 indexed attempt, uint8 indexed drawIndex, bytes32 encryptedValidity)");
const showdownEvent = parseAbiItem("event ShowdownRevealRequested(bytes32 encryptedOutcome)");

/**
 * Ticker fed by real ciphertext handles from recent DealValidationRequested / ShowdownRevealRequested
 * events of the factory's games. Renders the decorative strip first and swaps in real handles once
 * loaded; if the chain read fails or finds nothing it just keeps the decorative strip.
 */
export function LiveTicker({ seed = 1, reverse = false, className }: { seed?: number; reverse?: boolean; className?: string }) {
  const [handles, setHandles] = useState<string[]>();

  useEffect(() => {
    let live = true;
    (async () => {
      const pc = createPublicClient({ chain: sepolia, transport: http(SEPOLIA_RPC_URL) });
      const next = await pc.readContract({ address: FACTORY_ADDRESS, abi: tableFactoryAbi, functionName: "nextTableId" });
      const ids: bigint[] = [];
      for (let i = next - 1n; i >= 1n && ids.length < 12; i--) ids.push(i);
      if (!ids.length) return;
      const tables = await pc.multicall({
        allowFailure: false,
        contracts: ids.map((id) => ({ address: FACTORY_ADDRESS, abi: tableFactoryAbi, functionName: "getTable" as const, args: [id] as const })),
      });
      const games = tables.map((t) => t.gameAddress).filter((a) => a !== "0x0000000000000000000000000000000000000000") as Address[];
      if (!games.length) return;
      const head = await pc.getBlockNumber();
      const fromBlock = head > LOOKBACK_BLOCKS ? head - LOOKBACK_BLOCKS : 0n;
      // toBlock "latest": a load-balanced node may not have `head` yet.
      const [a, b] = await withRetry(
        () =>
          Promise.all([
            pc.getLogs({ address: games, event: validityEvent, fromBlock }),
            pc.getLogs({ address: games, event: showdownEvent, fromBlock }),
          ]),
        { lagTries: 4, otherTries: 2, delayMs: 1500 },
      );
      const all = [
        ...a.map((l) => ({ n: l.blockNumber, h: l.args.encryptedValidity as string })),
        ...b.map((l) => ({ n: l.blockNumber, h: l.args.encryptedOutcome as string })),
      ]
        .sort((x, y) => (x.n > y.n ? -1 : 1))
        .slice(0, 16)
        .map((x) => short(x.h));
      if (live && all.length >= 4) setHandles(all);
    })().catch((e) => console.warn("[ticker] using decorative handles:", e instanceof Error ? e.message.split("\n")[0] : e));
    return () => {
      live = false;
    };
  }, []);

  return <Ticker handles={handles} seed={seed} reverse={reverse} className={className} />;
}

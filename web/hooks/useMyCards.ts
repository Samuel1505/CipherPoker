"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAccount, usePublicClient } from "wagmi";
import type { Address, Hex } from "viem";
import { useZamaSDK } from "@zama-fhe/react-sdk";
import { dealAbi } from "@/lib/abi/deal";
import { CHAIN_ID } from "@/lib/contracts";
import { describeError } from "@/lib/errors";
import { decodeCard, type DecodedCard } from "@/lib/cards";
import { categoryFromScore } from "@/lib/hands";

export type CardsStep = "idle" | "signing" | "decrypting";

function lookup(clear: Record<string, unknown>, handle: Hex): unknown {
  return clear[handle] ?? clear[handle.toLowerCase()] ?? Object.entries(clear).find(([k]) => k.toLowerCase() === handle.toLowerCase())?.[1];
}

/**
 * User-decrypts my five cards: an EIP-712 permit signature (cached by the SDK), then the relayer
 * returns plaintext only to me. If a permit already exists we decrypt silently on mount.
 */
export function useMyCards(game: Address | undefined, available: boolean, isPlayer: boolean) {
  const sdk = useZamaSDK();
  const pc = usePublicClient({ chainId: CHAIN_ID });
  const { address } = useAccount();
  // Plaintext is keyed by game+wallet so switching either forgets it without an effect.
  const key = `${game}:${address}`;
  const [store, setStore] = useState<{ key: string; cards?: DecodedCard[]; category?: string }>({ key });
  const cards = store.key === key ? (store.cards ?? null) : null;
  const handCategory = store.key === key ? store.category : undefined;
  const [step, setStep] = useState<CardsStep>("idle");
  const [error, setError] = useState<string>();
  const [scoreStep, setScoreStep] = useState<"idle" | "decrypting">("idle");
  const busy = useRef(false);

  const decrypt = useCallback(async () => {
    if (!game || !pc || !address || busy.current) return;
    busy.current = true;
    setError(undefined);
    try {
      setStep("signing");
      await sdk.permits.grantPermit([game]);
      const handles = await Promise.all(
        [0, 1, 2, 3, 4].map((i) =>
          pc.readContract({ address: game, abi: dealAbi, functionName: "getMyPrivateCard", args: [i], account: address }),
        ),
      );
      setStep("decrypting");
      const clear = await sdk.decryption.decryptValues(handles.map((h) => ({ encryptedValue: h, contractAddress: game })));
      const decoded = handles.map((h) => {
        const v = lookup(clear, h);
        if (typeof v !== "bigint" && typeof v !== "number") throw new Error("The relayer returned no value for one of your cards.");
        return decodeCard(Number(v));
      });
      setStore((s) => ({ ...(s.key === key ? s : { key }), key, cards: decoded }));
    } catch (e) {
      setError(describeError(e));
    } finally {
      setStep("idle");
      busy.current = false;
    }
  }, [game, pc, address, sdk, key]);

  const decryptScore = useCallback(async () => {
    if (!game || !pc || !address) return;
    setScoreStep("decrypting");
    setError(undefined);
    try {
      await sdk.permits.grantPermit([game]);
      const handle = await pc.readContract({ address: game, abi: dealAbi, functionName: "getMyEncryptedHandScore", account: address });
      const clear = await sdk.decryption.decryptValues([{ encryptedValue: handle, contractAddress: game }]);
      const v = lookup(clear, handle);
      if (typeof v !== "bigint") throw new Error("The relayer returned no hand score.");
      const category = categoryFromScore(v);
      setStore((s) => ({ ...(s.key === key ? s : { key }), key, category }));
    } catch (e) {
      setError(describeError(e));
    } finally {
      setScoreStep("idle");
    }
  }, [game, pc, address, sdk, key]);

  // Silent reveal when a valid permit is already cached (no wallet popup).
  useEffect(() => {
    if (!available || !isPlayer || !game || !address || cards) return;
    let live = true;
    sdk.permits
      .hasPermit([game])
      .then((has) => {
        if (live && has) void decrypt();
      })
      .catch(() => {
        /* no cached permit: wait for the explicit button */
      });
    return () => {
      live = false;
    };
  }, [available, isPlayer, game, address, cards, sdk, decrypt]);

  return { cards, step, error, decrypt, handCategory, decryptScore, scoreBusy: scoreStep !== "idle" };
}

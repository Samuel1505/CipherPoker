"use client";
import type { ReactNode } from "react";
import { useAccount, useChainId, useSwitchChain } from "wagmi";
import { CHAIN_ID } from "@/lib/contracts";

/** Renders children only when a wallet is connected on Sepolia; otherwise explains what to do. */
export function NetworkGate({ children }: { children: ReactNode }) {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const { switchChain, isPending } = useSwitchChain();
  if (!isConnected) {
    return <Notice>Connect a wallet (top right) to take a seat.</Notice>;
  }
  if (chainId !== CHAIN_ID) {
    return (
      <Notice>
        Wrong network. CipherPoker runs on Sepolia only.{" "}
        <button type="button" onClick={() => switchChain({ chainId: CHAIN_ID })} disabled={isPending} className="text-amber underline underline-offset-2">
          {isPending ? "Switching…" : "Switch to Sepolia"}
        </button>
      </Notice>
    );
  }
  return <>{children}</>;
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "error" }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-sm border px-4 py-3 text-sm ${tone === "error" ? "border-rust/60 bg-rust/15 text-cream" : "border-white/10 bg-ink/70 text-cream/80"}`}
    >
      {children}
    </div>
  );
}

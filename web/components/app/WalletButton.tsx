"use client";
import { useAccount, useChainId, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { Wallet, AlertTriangle } from "lucide-react";
import { CHAIN_ID } from "@/lib/contracts";
import { shortAddr } from "@/lib/format";
import { describeError } from "@/lib/errors";

export function WalletButton() {
  const { address, isConnected, isReconnecting } = useAccount();
  const chainId = useChainId();
  const { connectors, connect, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: switching } = useSwitchChain();

  const base = "inline-flex h-9 items-center gap-2 rounded-sm px-4 font-display text-sm font-bold uppercase tracking-wider transition";

  if (isReconnecting && !isConnected) {
    return (
      <span role="status" className={`${base} border border-white/15 text-mist`}>
        Reconnecting…
      </span>
    );
  }

  if (!isConnected) {
    return (
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          disabled={isPending}
          onClick={() => connect({ connector: connectors[0], chainId: CHAIN_ID })}
          className={`${base} bg-amber text-ink hover:bg-amber-soft disabled:opacity-60`}
        >
          <Wallet className="h-4 w-4" aria-hidden="true" />
          {isPending ? "Connecting…" : "Connect wallet"}
        </button>
        {error ? <p role="alert" className="max-w-56 text-right text-xs text-rust">{describeError(error)}</p> : null}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {chainId !== CHAIN_ID ? (
        <button
          type="button"
          onClick={() => switchChain({ chainId: CHAIN_ID })}
          disabled={switching}
          className={`${base} border border-rust bg-rust/20 text-amber-soft hover:bg-rust/40`}
        >
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
          {switching ? "Switching…" : "Switch to Sepolia"}
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => disconnect()}
        title="Disconnect"
        className={`${base} border border-white/15 font-mono text-xs normal-case tracking-normal text-cream hover:border-amber`}
      >
        <span className="h-2 w-2 rounded-full bg-felt-2" aria-hidden="true" />
        {shortAddr(address)}
      </button>
    </div>
  );
}

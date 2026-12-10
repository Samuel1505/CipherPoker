import { explorerTx } from "@/lib/contracts";
import type { TxState } from "@/hooks/useTx";

export function TxNote({ tx }: { tx: TxState }) {
  if (tx.status === "idle") return null;
  const label =
    tx.status === "signing" ? "Confirm in your wallet…" : tx.status === "pending" ? "Waiting for confirmation…" : tx.status === "confirmed" ? "Confirmed." : null;
  return (
    <p role={tx.status === "failed" ? "alert" : "status"} className={`mt-2 text-sm ${tx.status === "failed" ? "text-rust" : "text-mist"}`}>
      {tx.status === "failed" ? `Failed: ${tx.error}` : label}{" "}
      {tx.hash ? (
        <a href={explorerTx(tx.hash)} target="_blank" rel="noreferrer" className="font-mono text-xs text-amber underline-offset-2 hover:underline">
          view tx
        </a>
      ) : null}
    </p>
  );
}

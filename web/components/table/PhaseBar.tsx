import { Clock } from "lucide-react";
import { CARDS_TO_DEAL, PHASE_LABEL, Phase } from "@/lib/contracts";
import { formatCountdown } from "@/lib/format";

export function PhaseBar({ phase, drawn, deadline, now, title }: { phase: Phase; drawn: number; deadline: number; now: number; title: string }) {
  const remaining = deadline && now ? deadline - now : null;
  const terminal = phase === Phase.Settled || phase === Phase.Aborted;
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-sm border border-white/10 bg-ink/80 px-4 py-3 backdrop-blur">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-brass">{title}</p>
        <p className={`font-display text-2xl font-bold uppercase tracking-wide ${phase === Phase.Aborted ? "text-rust" : "text-amber-soft"}`}>{PHASE_LABEL[phase]}</p>
      </div>
      <div className="min-w-40 flex-1">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-mist">
          <span>Deal progress</span>
          <span>{drawn} / {CARDS_TO_DEAL}</span>
        </div>
        <div className="mt-1.5 flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={CARDS_TO_DEAL} aria-valuenow={drawn} aria-label="Cards dealt">
          {Array.from({ length: CARDS_TO_DEAL }, (_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < drawn ? "bg-amber" : "bg-white/10"}`} />
          ))}
        </div>
      </div>
      {!terminal && remaining !== null ? (
        <div className={`flex items-center gap-2 font-mono text-sm ${remaining <= 0 ? "text-rust" : remaining < 120 ? "text-amber-soft" : "text-cream"}`}>
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span aria-label="Time left in this phase">{remaining <= 0 ? "expired" : formatCountdown(remaining)}</span>
        </div>
      ) : null}
    </div>
  );
}

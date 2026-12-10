"use client";
import type { ReactNode } from "react";
import { Eye, Hourglass, Layers, Loader2, Swords, TimerReset } from "lucide-react";
import { NetworkGate, Notice } from "@/components/app/NetworkGate";
import { CARDS_TO_DEAL, Phase } from "@/lib/contracts";
import type { DealState } from "@/hooks/useDeal";
import type { CardsStep } from "@/hooks/useMyCards";

const btnPrimary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-sm bg-amber px-7 font-display text-lg font-bold uppercase tracking-wider text-ink transition hover:bg-amber-soft disabled:cursor-not-allowed disabled:opacity-60";
const btnGhost =
  "inline-flex h-12 items-center justify-center gap-2 rounded-sm border border-cream/30 px-6 font-display text-lg font-semibold uppercase tracking-wider transition hover:border-amber hover:text-amber-soft disabled:cursor-not-allowed disabled:opacity-50";

const DEAL_STEP_TEXT: Record<string, string> = {
  starting: "Drawing a card under encryption. Confirm the transaction in your wallet.",
  "awaiting-proof": "Waiting for the Zama relayer to prove the draw. This can take 30 seconds or more.",
  finalizing: "Submitting the proof. Confirm the transaction in your wallet.",
};
const SHOW_STEP_TEXT: Record<string, string> = {
  evaluating: "Scoring hands under encryption. Confirm each transaction in your wallet.",
  "awaiting-proof": "Waiting for the Zama relayer to prove the outcome. This can take 30 seconds or more.",
  finalizing: "Submitting the proof. Confirm the transaction in your wallet.",
};

function Progress({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-start gap-2 text-sm text-cream/80">
      <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export interface ActionPanelProps {
  phase: Phase;
  drawn: number;
  isPlayer: boolean;
  expired: boolean;
  evaluatedMine: boolean;
  deal: DealState & { run: () => void; stop: () => void };
  showdown: { running: boolean; step: string; detail?: string; error?: string; run: () => void };
  cards: { revealed: boolean; step: CardsStep; error?: string; decrypt: () => void; handCategory?: string; decryptScore: () => void; scoreBusy: boolean };
  expire: { busy: boolean; error?: string; run: () => void };
  outcomeText?: string;
}

export function ActionPanel(p: ActionPanelProps) {
  const errors = [p.deal.error, p.showdown.error, p.cards.error, p.expire.error].filter(Boolean) as string[];
  const dealPhase = [Phase.Ready, Phase.Dealing, Phase.RetryRequired, Phase.AwaitingValidation].includes(p.phase);
  const expirable = [Phase.AwaitingValidation, Phase.RetryRequired, Phase.Dealing, Phase.Dealt, Phase.AwaitingShowdown].includes(p.phase);

  return (
    <section aria-label="Actions" className="space-y-4 rounded-sm border border-white/10 bg-ink/80 p-5 backdrop-blur">
      {p.expired && expirable ? (
        <div role="alert" className="flex flex-col gap-3 rounded-sm border border-rust/70 bg-rust/20 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-xl font-bold uppercase tracking-wide text-amber-soft">This phase has timed out</p>
            <p className="text-sm text-cream/80">
              {p.phase === Phase.AwaitingValidation
                ? "The draw was not finalized in time. Expiring gives the players one more window to retry."
                : "Nobody acted before the deadline. Anyone can expire the phase, which aborts the round with no winner."}
            </p>
          </div>
          <NetworkGate>
            <button type="button" className={btnPrimary} onClick={p.expire.run} disabled={p.expire.busy}>
              <TimerReset className="h-5 w-5" aria-hidden="true" />
              {p.expire.busy ? "Expiring…" : "Expire phase"}
            </button>
          </NetworkGate>
        </div>
      ) : null}

      {p.phase === Phase.Aborted ? (
        <Notice tone="error">
          <strong className="font-display text-lg uppercase tracking-wide">Round aborted. No winner.</strong>
          <br />A phase deadline passed without the next step. Each game contract supports one round, so start a new table from the lobby.
        </Notice>
      ) : null}

      {p.phase === Phase.Settled ? (
        <div className="space-y-3">
          <p className="font-display text-xl uppercase tracking-wide text-amber-soft">{p.outcomeText}</p>
          <p className="text-sm text-cream/70">Verified on-chain: the contract only accepts the outcome together with a KMS decryption proof. Opponent cards were never revealed.</p>
          {p.isPlayer && p.evaluatedMine ? (
            p.cards.handCategory ? (
              <p className="text-sm">Your hand: <strong className="text-amber-soft">{p.cards.handCategory}</strong></p>
            ) : (
              <NetworkGate>
                <button type="button" className={btnGhost} onClick={p.cards.decryptScore} disabled={p.cards.scoreBusy}>
                  {p.cards.scoreBusy ? "Decrypting…" : "Decrypt my hand score"}
                </button>
              </NetworkGate>
            )
          ) : null}
        </div>
      ) : null}

      {dealPhase && !(p.expired && expirable) ? (
        <div className="space-y-3">
          {!p.isPlayer ? (
            <Notice>Spectating. Only the two seated players can deal. Cards stay encrypted for everyone else.</Notice>
          ) : (
            <NetworkGate>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className={btnPrimary} onClick={p.deal.run} disabled={p.deal.running}>
                  <Layers className="h-5 w-5" aria-hidden="true" />
                  {p.deal.running ? "Dealing…" : p.drawn === 0 ? "Deal the cards" : `Resume dealing (${p.drawn}/${CARDS_TO_DEAL})`}
                </button>
                {p.deal.running ? <button type="button" className={btnGhost} onClick={p.deal.stop}>Pause after this card</button> : null}
              </div>
              {p.deal.running ? <Progress>{DEAL_STEP_TEXT[p.deal.step]}</Progress> : null}
              {p.deal.rejected > 0 ? (
                <p className="text-xs text-mist">Re-shuffled {p.deal.rejected}×. The contract rejects duplicate draws and tries again; this is normal.</p>
              ) : null}
              <p className="text-xs text-mist">Each card takes two transactions (draw, then verified finalize), so a full deal needs about 20 wallet confirmations.</p>
            </NetworkGate>
          )}
        </div>
      ) : null}

      {p.phase === Phase.Dealt ? (
        <div className="space-y-3">
          {p.isPlayer ? (
            <NetworkGate>
              <div className="flex flex-wrap gap-3">
                {!p.cards.revealed ? (
                  <button type="button" className={btnPrimary} onClick={p.cards.decrypt} disabled={p.cards.step !== "idle"}>
                    <Eye className="h-5 w-5" aria-hidden="true" />
                    {p.cards.step === "signing" ? "Sign in wallet…" : p.cards.step === "decrypting" ? "Decrypting…" : "Reveal my hand"}
                  </button>
                ) : null}
                <button type="button" className={p.cards.revealed ? btnPrimary : btnGhost} onClick={p.showdown.run} disabled={p.showdown.running}>
                  <Swords className="h-5 w-5" aria-hidden="true" />
                  {p.showdown.running ? "Running showdown…" : "Score hands & settle"}
                </button>
              </div>
              {p.cards.step !== "idle" ? <Progress>{p.cards.step === "signing" ? "Sign the EIP-712 message that lets only you decrypt your cards." : "Asking the network to decrypt your five cards for you only…"}</Progress> : null}
              {p.showdown.running ? <Progress>{p.showdown.detail ?? SHOW_STEP_TEXT[p.showdown.step]}</Progress> : null}
              <p className="text-xs text-mist">Reveal your hand first if you want to see it; scoring runs on ciphertext either way.</p>
            </NetworkGate>
          ) : (
            <Notice>Spectating. The players are looking at their hands.</Notice>
          )}
        </div>
      ) : null}

      {p.phase === Phase.AwaitingShowdown ? (
        <div className="space-y-3">
          <Notice>Both hands are scored. Only the outcome is about to be decrypted and verified.</Notice>
          <NetworkGate>
            <button type="button" className={btnPrimary} onClick={p.showdown.run} disabled={p.showdown.running}>
              <Hourglass className="h-5 w-5" aria-hidden="true" />
              {p.showdown.running ? "Revealing…" : "Reveal the result"}
            </button>
            {p.showdown.running ? <Progress>{SHOW_STEP_TEXT[p.showdown.step]}</Progress> : null}
          </NetworkGate>
        </div>
      ) : null}

      {errors.map((e, i) => (
        <Notice key={i} tone="error">{e}</Notice>
      ))}
    </section>
  );
}

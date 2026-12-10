import { Eye, Layers, ShieldCheck } from "lucide-react";

const STEPS = [
  {
    n: "01",
    title: "Your hand",
    icon: Eye,
    body: "Five cards are dealt to each seat as ciphertext. Only your wallet can ask the network to decrypt yours, with a signed request. Your opponent's cards never leave the sealed state.",
  },
  {
    n: "02",
    title: "The deal",
    icon: Layers,
    body: "The contract draws random, unique cards entirely under encryption. A rejected draw (a duplicate) is retried automatically, so no deck ever exists in plaintext, anywhere.",
  },
  {
    n: "03",
    title: "The reveal",
    icon: ShieldCheck,
    body: "Both hands are scored on ciphertext and compared. Only the outcome (player one, player two, or draw) is decrypted, with a proof the contract verifies before it settles.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="relative mx-auto w-full max-w-6xl scroll-mt-8 px-5 py-24 sm:px-8">
      <div className="flex items-end justify-between gap-6 border-b border-white/10 pb-6">
        <h2 className="display text-4xl font-bold sm:text-6xl">
          How it <span className="text-amber">works</span>
        </h2>
        <p className="hidden max-w-xs text-right font-mono text-[11px] uppercase tracking-[0.2em] text-mist sm:block">
          Three steps. One round. Zero visible hands.
        </p>
      </div>
      <ol className="mt-12 grid gap-px overflow-hidden rounded-sm border border-white/10 bg-white/10 md:grid-cols-3">
        {STEPS.map(({ n, title, icon: Icon, body }) => (
          <li key={n} className="group relative bg-ink-2 p-8 transition hover:bg-ink-3">
            <div className="flex items-start justify-between">
              <span className="font-display text-7xl font-bold leading-none text-amber/90">{n}</span>
              <Icon className="h-6 w-6 text-brass" aria-hidden="true" />
            </div>
            <h3 className="display mt-8 text-3xl font-bold">{title}</h3>
            <p className="mt-3 leading-relaxed text-cream/70">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

import { CardBack, CardFace } from "@/components/cards/PlayingCard";
import { decodeCard } from "@/lib/cards";
import { fakeHandle } from "@/lib/ciphertext";

const ROWS = [
  ["Public chain, plain cards", "Every card is readable in storage. The game is over before it starts."],
  ["Off-chain server", "Hands stay hidden, but you trust whoever runs the deck and the scoring."],
  ["CipherPoker with FHE", "The contract computes on ciphertext. The rules are on-chain, the cards are not."],
];

export function WhyFhe() {
  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-2">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-brass">Why FHE</p>
        <h2 className="display mt-4 text-5xl font-bold sm:text-7xl">
          Compute on <span className="text-amber">sealed</span> cards
        </h2>
        <p className="mt-5 max-w-lg leading-relaxed text-cream/70">
          Fully homomorphic encryption lets a smart contract add, compare and select values it cannot read. CipherPoker
          draws, de-duplicates and scores five-card hands this way, and decrypts one thing: who won.
        </p>
        <ul className="mt-8 space-y-px overflow-hidden rounded-sm border border-white/10 bg-white/10">
          {ROWS.map(([t, d], i) => (
            <li key={t} className={`bg-ink-2 p-5 ${i === 2 ? "border-l-2 border-amber" : ""}`}>
              <p className={`font-display text-xl font-bold uppercase tracking-wide ${i === 2 ? "text-amber-soft" : "text-cream"}`}>
                {t}
              </p>
              <p className="mt-1 text-sm text-cream/65">{d}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative mx-auto flex w-full max-w-md items-center justify-center py-8" aria-hidden="true">
        <div className="lamp absolute inset-0" />
        <div className="relative grid w-full grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="-rotate-6">
            <CardBack handle={fakeHandle(7)} />
          </div>
          <div className="flex flex-col items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-amber">
            <span>decrypt</span>
            <span className="text-xl">→</span>
            <span className="text-mist">you only</span>
          </div>
          <div className="rotate-6">
            <CardFace card={decodeCard(4 * 12 + 3)} />
          </div>
        </div>
      </div>
    </section>
  );
}

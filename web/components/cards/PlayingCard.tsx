import { type DecodedCard, isRedSuit, rankLabel } from "@/lib/cards";
import { SuitGlyph } from "./Suit";

export const CARD_ASPECT = "5 / 7";

/** Cream-faced playing card. Size is controlled by the parent width (aspect-ratio keeps proportions). */
export function CardFace({ card, className = "" }: { card: DecodedCard; className?: string }) {
  const red = isRedSuit(card.suit);
  const label = rankLabel(card.rank);
  return (
    <div className={`@container w-full ${className}`}>
    <div
      role="img"
      aria-label={`${label} of ${card.suit}`}
      style={{ aspectRatio: CARD_ASPECT }}
      className={`relative w-full select-none text-[10cqw] overflow-hidden rounded-[7%/5%] border border-black/30 bg-[linear-gradient(160deg,#fbf5e4,#e9dcb9)] shadow-[0_10px_30px_-8px_rgb(0_0_0/0.8),inset_0_0_0_2px_rgb(255_255_255/0.35)] ${
        red ? "text-[#a3261c]" : "text-[#16191c]"
      }`}
    >
      <div className="absolute left-[9%] top-[6%] flex flex-col items-center leading-none">
        <span className="font-display font-bold" style={{ fontSize: "2.1em" }}>
          {label}
        </span>
        <SuitGlyph suit={card.suit} className="mt-[0.15em] h-[1.1em] w-[1.1em]" />
      </div>
      <SuitGlyph
        suit={card.suit}
        className="absolute left-1/2 top-1/2 h-[46%] w-[46%] -translate-x-1/2 -translate-y-1/2"
      />
      <div className="absolute bottom-[6%] right-[9%] flex rotate-180 flex-col items-center leading-none">
        <span className="font-display font-bold" style={{ fontSize: "2.1em" }}>
          {label}
        </span>
        <SuitGlyph suit={card.suit} className="mt-[0.15em] h-[1.1em] w-[1.1em]" />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_15%,rgb(255_255_255/0.35),transparent_55%)]" />
    </div>
    </div>
  );
}

/** Sealed / encrypted card back: ciphertext texture, lock + FHE motif. */
export function CardBack({
  className = "",
  handle,
  label = "Sealed card",
}: {
  className?: string;
  /** Optional truncated ciphertext handle printed on the back. */
  handle?: string;
  label?: string;
}) {
  return (
    <div className={`@container w-full ${className}`}>
    <div
      role="img"
      aria-label={label}
      style={{ aspectRatio: CARD_ASPECT }}
      className={`card-back-pattern relative w-full select-none text-[10cqw] overflow-hidden rounded-[7%/5%] border border-amber/40 shadow-[0_10px_30px_-8px_rgb(0_0_0/0.85),inset_0_0_0_3px_rgb(5_12_13/0.9),inset_0_0_0_4px_rgb(232_162_60/0.35)] ${className}`}
    >
      <div className="absolute inset-[9%] rounded-[6%/4%] border border-amber/30" />
      <div className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-[0.35em]">
        <svg viewBox="0 0 24 24" className="h-[2.4em] w-[2.4em] text-amber" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
          <rect x="5" y="11" width="14" height="9" rx="2" fill="rgb(232 162 60 / 0.15)" />
          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
          <circle cx="12" cy="15.5" r="1.2" fill="currentColor" />
        </svg>
        <span className="font-display text-[1.15em] font-bold tracking-[0.3em] text-amber-soft">FHE</span>
      </div>
      {handle ? (
        <span className="absolute inset-x-0 bottom-[7%] text-center font-mono text-[0.5em] tracking-wider text-amber/70">
          {handle}
        </span>
      ) : null}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-amber/10 to-transparent [animation:sheen_6s_ease-in-out_infinite] motion-reduce:hidden" />
      </div>
    </div>
    </div>
  );
}

import type { DecodedCard } from "@/lib/cards";
import { CARD_ASPECT, CardBack, CardFace } from "@/components/cards/PlayingCard";

/** Sealed card that flips to its face once `card` is provided (decrypted). */
export function FlipCard({ card, handle, label }: { card?: DecodedCard | null; handle?: string; label?: string }) {
  return (
    <div className="flip-scene w-full" style={{ aspectRatio: CARD_ASPECT }}>
      <div className="flip-inner" data-revealed={card ? "true" : "false"}>
        <div className="flip-face">
          <CardBack handle={handle} label={label} />
        </div>
        <div className="flip-face flip-face-front">{card ? <CardFace card={card} /> : <CardBack />}</div>
      </div>
    </div>
  );
}

export function EmptySlot() {
  return (
    <div
      aria-hidden="true"
      style={{ aspectRatio: CARD_ASPECT }}
      className="w-full rounded-[7%/5%] border border-dashed border-cream/20 bg-black/15"
    />
  );
}

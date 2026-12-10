import type { Address } from "viem";
import { Check } from "lucide-react";
import type { DecodedCard } from "@/lib/cards";
import { shortAddr } from "@/lib/format";
import { fakeHandle } from "@/lib/ciphertext";
import { EmptySlot, FlipCard } from "./FlipCard";

export type SeatResult = "winner" | "loser" | "draw" | null;

export function Seat({
  title,
  address,
  isYou,
  dealtCount,
  cards,
  evaluated,
  result,
  seatSeed,
  handCategory,
}: {
  title: string;
  address: Address;
  isYou: boolean;
  /** How many of this seat's 5 cards have been dealt (sealed). */
  dealtCount: number;
  /** Decrypted cards, only ever passed for the viewer's own seat. */
  cards: DecodedCard[] | null;
  evaluated: boolean;
  result: SeatResult;
  seatSeed: number;
  handCategory?: string;
}) {
  const hue = parseInt(address.slice(2, 8), 16) % 360;
  return (
    <div
      className={`mx-auto w-full max-w-md rounded-md px-3 py-3 transition sm:px-5 md:max-w-lg ${result === "winner" ? "winner-glow bg-amber/10" : "bg-black/25"} ${result === "loser" ? "opacity-60" : ""}`}
    >
      <div className="mb-3 flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-amber/50 font-display text-sm font-bold text-ink"
          style={{ background: `linear-gradient(135deg, hsl(${hue} 45% 62%), hsl(${(hue + 50) % 360} 40% 40%))` }}
        >
          {address.slice(2, 4).toUpperCase()}
        </span>
        <div className="min-w-0 leading-tight">
          <p className="font-display text-lg font-bold uppercase tracking-wide">
            {title}
            {isYou ? <span className="ml-2 rounded-sm bg-amber px-1.5 py-0.5 align-middle font-mono text-[10px] font-medium tracking-widest text-ink">YOU</span> : null}
          </p>
          <p className="font-mono text-[11px] text-mist">{shortAddr(address)}</p>
        </div>
        <div className="ml-auto flex flex-col items-end gap-1 text-right">
          {result === "winner" ? <span className="font-display text-lg font-bold uppercase tracking-widest text-amber-soft">Winner</span> : null}
          {result === "draw" ? <span className="font-display text-lg font-bold uppercase tracking-widest text-cream">Draw</span> : null}
          {evaluated ? (
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-widest text-[#7fd1a6]">
              <Check className="h-3 w-3" aria-hidden="true" /> scored
            </span>
          ) : null}
          {handCategory ? <span className="font-display text-sm uppercase tracking-wide text-amber-soft">{handCategory}</span> : null}
        </div>
      </div>
      <div className="mx-auto grid max-w-[27rem] grid-cols-5 gap-1.5 sm:gap-3">
        {[0, 1, 2, 3, 4].map((i) =>
          i < dealtCount ? (
            <div key={i} className="deal-in" style={{ "--delay": `${i * 0.08}s` } as React.CSSProperties}>
              <FlipCard
                card={cards?.[i]}
                handle={fakeHandle(seatSeed * 10 + i)}
                label={cards ? undefined : isYou ? "Your sealed card" : "Opponent's sealed card"}
              />
            </div>
          ) : (
            <EmptySlot key={i} />
          ),
        )}
      </div>
    </div>
  );
}

import type { Suit } from "@/lib/cards";

const PATHS: Record<Suit, string> = {
  spades:
    "M50 6C50 6 12 38 12 62c0 14 10 22 21 22 7 0 13-3 17-9-1 8-4 14-10 19h20c-6-5-9-11-10-19 4 6 10 9 17 9 11 0 21-8 21-22C88 38 50 6 50 6Z",
  hearts:
    "M50 92C50 92 8 62 8 34 8 18 20 8 33 8c9 0 14 5 17 11 3-6 8-11 17-11 13 0 25 10 25 26 0 28-42 58-42 58Z",
  diamonds: "M50 4 86 50 50 96 14 50Z",
  clubs:
    "M50 8c-11 0-19 8-19 18 0 4 1 7 3 10-3-2-6-3-10-3-10 0-18 8-18 18s8 18 18 18c6 0 11-3 14-7-1 9-4 17-10 22h44c-6-5-9-13-10-22 3 4 8 7 14 7 10 0 18-8 18-18s-8-18-18-18c-4 0-7 1-10 3 2-3 3-6 3-10 0-10-8-18-19-18Z",
};

export function SuitGlyph({ suit, className }: { suit: Suit; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className} fill="currentColor">
      <path d={PATHS[suit]} />
    </svg>
  );
}

import { fakeHandle } from "@/lib/ciphertext";

/**
 * Scrolling strip of ciphertext handles. Decorative until fed with real
 * DealValidationRequested / ShowdownRevealRequested handles via `handles`.
 */
export function Ticker({
  handles,
  reverse = false,
  seed = 1,
  className = "",
}: {
  handles?: string[];
  reverse?: boolean;
  seed?: number;
  className?: string;
}) {
  const items = handles?.length
    ? handles
    : Array.from({ length: 14 }, (_, i) => fakeHandle(seed * 100 + i));
  const row = items.map((h, i) => (
    <span key={`${h}-${i}`} className="flex shrink-0 items-center gap-4 px-4">
      <span className="text-brass">CT</span>
      <span className="text-mist">{h}</span>
      <span aria-hidden="true" className="text-amber/60">◆</span>
    </span>
  ));
  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden border-y border-white/5 bg-ink/60 py-2 font-mono text-[11px] tracking-wider backdrop-blur ${className}`}
    >
      <div className={`flex w-max ${reverse ? "ticker-track-rev" : "ticker-track"}`}>
        <div className="flex">{row}</div>
        <div className="flex">{row}</div>
      </div>
    </div>
  );
}

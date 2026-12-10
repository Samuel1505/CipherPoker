import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { decodeCard } from "@/lib/cards";
import { CardBack, CardFace } from "@/components/cards/PlayingCard";
import { Atmosphere } from "@/components/ui/Atmosphere";
import { LiveTicker } from "@/components/ui/LiveTicker";
import { fakeHandle } from "@/lib/ciphertext";

type Floater = {
  kind: "face" | "back";
  id?: number;
  className: string;
  style: React.CSSProperties;
};

// Decorative hand: A♠ K♠ Q♠ J♠ 10♠ would be too neat — use an uneven spread.
const FLOATERS: Floater[] = [
  { kind: "face", id: decodeId(14, 3), className: "left-[3%] top-[86%] w-12 sm:top-[56%] sm:w-20 md:top-[50%] md:w-28 lg:left-[5%] lg:w-36", style: { "--r": "-14deg", "--dr": "4deg", "--dur": "10s" } as React.CSSProperties },
  { kind: "back", className: "left-[14%] top-[74%] hidden w-16 opacity-80 sm:block md:top-[66%] md:w-24 lg:left-[16%]", style: { "--r": "9deg", "--dr": "-4deg", "--dur": "12s", "--delay": "-3s" } as React.CSSProperties },
  { kind: "back", className: "right-[3%] top-[86%] w-12 opacity-85 sm:top-[58%] sm:w-20 md:top-[48%] md:w-28 lg:right-[5%] lg:w-36", style: { "--r": "13deg", "--dr": "-3deg", "--dur": "11s", "--delay": "-5s" } as React.CSSProperties },
  { kind: "face", id: decodeId(12, 2), className: "right-[14%] top-[72%] hidden w-20 md:top-[64%] md:block lg:right-[16%] lg:w-28", style: { "--r": "-8deg", "--dr": "5deg", "--dur": "9s", "--delay": "-1s" } as React.CSSProperties },
];

function decodeId(rank: number, suit: number) {
  return (rank - 2) * 4 + suit;
}

export function Hero() {
  return (
    <section className="relative isolate flex min-h-svh flex-col overflow-hidden">
      <Image
        src="/images/cipherpoker.jpeg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="-z-20 object-cover object-[50%_40%] saturate-[0.95] sm:object-contain sm:object-[50%_50%] sm:[mask-image:linear-gradient(90deg,transparent,#000_14%,#000_86%,transparent)]"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(5_12_13/0.35)_0%,rgb(5_12_13/0.0)_30%,rgb(5_12_13/0.15)_65%,rgb(5_12_13/0.85)_96%,#050c0d_100%)]" />
      <div aria-hidden="true" className="lamp absolute -top-24 right-[12%] -z-10 h-80 w-80" />
      <div aria-hidden="true" className="lamp absolute left-[8%] top-[30%] -z-10 h-64 w-64 [animation-delay:-3s]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_45%_38%_at_50%_52%,rgb(5_12_13/0.6),transparent)]" />
      <Atmosphere />

      <LiveTicker seed={1} className="relative z-20" />

      <div className="relative z-20 flex items-center justify-between px-5 pt-5 font-mono text-[10px] uppercase tracking-[0.22em] text-mist sm:px-8 sm:text-[11px]">
        <span className="flex items-center gap-2 text-amber-soft">
          <span className="pulse-dot inline-block h-1.5 w-1.5 rounded-full bg-amber" aria-hidden="true" />
          Table open
        </span>
        <span>Zama FHE protocol · Sepolia</span>
      </div>

      {FLOATERS.map((f, i) => (
        <div
          key={i}
          aria-hidden="true"
          className={`float-card pointer-events-none absolute z-10 ${f.className}`}
          style={f.style}
        >
          {f.kind === "face" ? (
            <CardFace card={decodeCard(f.id!)} />
          ) : (
            <CardBack handle={fakeHandle(i + 40)} />
          )}
        </div>
      ))}

      <div className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-5 py-16 text-center">
        <p className="rise-in font-mono text-[10px] uppercase tracking-[0.22em] text-brass sm:text-[11px] sm:tracking-[0.4em]" style={{ "--delay": "0.05s" } as React.CSSProperties}>
          Five-card showdown · two players
        </p>
        <h1
          className="display rise-in mt-5 text-[clamp(3rem,10vw,8rem)] font-extrabold text-cream drop-shadow-[0_6px_40px_rgb(0_0_0/0.8)]"
          style={{ "--delay": "0.15s" } as React.CSSProperties}
        >
          Cipher<span className="text-amber">Poker</span>
        </h1>
        <p
          className="rise-in mt-6 font-display text-xl font-semibold uppercase tracking-wide text-cream sm:text-3xl"
          style={{ "--delay": "0.3s" } as React.CSSProperties}
        >
          Where every card stays <span className="text-amber">encrypted.</span>
        </p>
        <p
          className="rise-in mt-5 max-w-xl text-sm leading-relaxed text-cream/80 sm:text-base"
          style={{ "--delay": "0.4s" } as React.CSSProperties}
        >
          Cards are dealt and compared under fully homomorphic encryption. Nobody sees a hand: not the chain, not your
          opponent, not us. Only the verified winner is revealed.
        </p>

        <div className="rise-in mt-9 flex flex-col items-center gap-3 sm:flex-row" style={{ "--delay": "0.5s" } as React.CSSProperties}>
          <Link
            href="/lobby"
            className="group inline-flex h-11 items-center gap-2 rounded-sm bg-amber px-6 font-display text-base font-bold uppercase tracking-wider text-ink transition hover:bg-amber-soft"
          >
            Take a seat
            <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" aria-hidden="true" />
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex h-11 items-center gap-2 rounded-sm border border-cream/30 px-6 font-display text-base font-semibold uppercase tracking-wider text-cream transition hover:border-amber hover:text-amber-soft"
          >
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            How it works
          </a>
        </div>

        <ul className="rise-in mt-10 flex flex-wrap justify-center gap-3" style={{ "--delay": "0.65s" } as React.CSSProperties}>
          {[
            ["5", "cards"],
            ["2", "players"],
            ["Sepolia", "testnet"],
          ].map(([v, l]) => (
            <li
              key={l}
              className="flex items-baseline gap-2 rounded-sm border border-white/10 bg-ink/60 px-4 py-2 backdrop-blur"
            >
              <span className="font-display text-2xl font-bold text-amber-soft">{v}</span>
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-mist">{l}</span>
            </li>
          ))}
        </ul>
      </div>

      <LiveTicker seed={2} reverse className="relative z-20" />
    </section>
  );
}

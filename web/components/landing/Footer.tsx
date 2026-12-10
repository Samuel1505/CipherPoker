import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/10 px-5 py-10 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
        <Link href="/" className="display text-2xl font-bold">
          Cipher<span className="text-amber">Poker</span>
        </Link>
        <p className="max-w-md font-mono text-[11px] uppercase leading-relaxed tracking-[0.15em] text-mist">
          Built for the Zama Developer Program · v0.1 · Sepolia only · No wagering, no real funds. Repeat rounds and
          match history are coming soon.
        </p>
      </div>
    </footer>
  );
}

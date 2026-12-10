import Link from "next/link";
import { WalletButton } from "./WalletButton";

export function AppHeader() {
  return (
    <header className="relative z-30 flex items-center justify-between border-b border-white/10 bg-ink/80 px-5 py-3 backdrop-blur sm:px-8">
      <Link href="/" className="display text-2xl font-bold">
        Cipher<span className="text-amber">Poker</span>
      </Link>
      <nav className="flex items-center gap-5">
        <Link href="/lobby" className="hidden font-mono text-[11px] uppercase tracking-[0.2em] text-mist hover:text-amber-soft sm:block">
          Lobby
        </Link>
        <WalletButton />
      </nav>
    </header>
  );
}

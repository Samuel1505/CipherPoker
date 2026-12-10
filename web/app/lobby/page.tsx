import Link from "next/link";

export const metadata = { title: "Lobby — CipherPoker" };

export default function LobbyPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-5 text-center">
      <h1 className="display text-6xl font-bold">Lobby</h1>
      <p className="text-mist">Wallet, tables and matchmaking arrive in the next step.</p>
      <Link href="/" className="text-amber underline-offset-4 hover:underline">
        Back home
      </Link>
    </main>
  );
}

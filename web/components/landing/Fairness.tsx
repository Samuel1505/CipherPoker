import Image from "next/image";
import { Atmosphere } from "@/components/ui/Atmosphere";

const POINTS = [
  ["Private dealing", "Cards are generated and assigned inside the FHE co-processor. There is no plaintext deck to leak, shuffle early or peek at."],
  ["Player-only decryption", "ACLs grant each seat access to its own five handles. Ask for the opponent's and the network refuses to answer."],
  ["Verified reveal", "The outcome is decrypted publicly, but the contract only accepts it with a KMS signature proof. No proof, no result."],
  ["Timeouts", "Every phase has a 15-minute deadline. If a player stalls, anyone can expire the phase and the round aborts with no winner."],
];

export function Fairness() {
  return (
    <section className="relative isolate overflow-hidden border-y border-white/10">
      <Image
        src="/images/cipherpoker.jpeg"
        alt=""
        fill
        sizes="100vw"
        className="-z-20 scale-125 object-cover object-[78%_60%] opacity-90"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#050c0d_12%,rgb(5_12_13/0.7)_55%,rgb(5_12_13/0.35))]" />
      <Atmosphere grain={false} />
      <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-brass">The fairness model</p>
          <h2 className="display mt-4 text-5xl font-bold sm:text-7xl">
            Nobody gets to <span className="text-amber">peek.</span>
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-cream/70">
            Poker is a game of hidden information. Putting it on a public chain usually means giving that up. Here the
            chain keeps the rules, and encryption keeps the secrets.
          </p>
        </div>
        <dl className="grid gap-6 sm:grid-cols-2">
          {POINTS.map(([t, d]) => (
            <div key={t} className="rounded-sm border border-white/10 bg-ink/70 p-6 backdrop-blur">
              <dt className="font-display text-2xl font-bold uppercase tracking-wide text-amber-soft">{t}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-cream/70">{d}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

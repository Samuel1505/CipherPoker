import Image from "next/image";
import { Atmosphere } from "@/components/ui/Atmosphere";

/** Full-bleed painting with a readable scrim, for lobby and table screens. */
export function Backdrop({ position = "50% 40%", dim = 0.55 }: { position?: string; dim?: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <Image
        src="/images/cipherpoker.jpeg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
        style={{ objectPosition: position }}
      />
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgb(5 12 13 / ${dim}), rgb(5 12 13 / ${dim * 0.6}) 40%, rgb(5 12 13 / ${Math.min(dim + 0.35, 0.95)}))` }} />
      <Atmosphere />
    </div>
  );
}

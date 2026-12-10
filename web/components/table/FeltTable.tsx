import type { ReactNode } from "react";

/** Oval felt table with a worn leather rim and brass inlay. Children are laid out top→bottom inside. */
export function FeltTable({ top, center, bottom }: { top: ReactNode; center: ReactNode; bottom: ReactNode }) {
  return (
    <div className="relative rounded-[2.5rem] bg-[linear-gradient(145deg,#4a2f1c,#24150b_55%,#3a2415)] p-2.5 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.9)] md:rounded-[50%/38%] md:p-4">
      <div className="relative overflow-hidden rounded-[2rem] bg-[radial-gradient(ellipse_at_50%_45%,#1d7552_0%,#0f3b2a_55%,#082418_100%)] px-3 py-6 shadow-[inset_0_0_80px_rgb(0_0_0/0.55)] sm:px-8 md:rounded-[50%/36%] md:px-24 md:py-14">
        <div aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-[1.6rem] border border-brass/30 md:inset-6 md:rounded-[50%/36%]" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-overlay [background-image:repeating-linear-gradient(45deg,#fff_0_1px,transparent_1px_4px)]" />
        <div className="relative space-y-4 md:space-y-5">
          {top}
          <div className="grid min-h-16 place-items-center text-center">{center}</div>
          {bottom}
        </div>
      </div>
    </div>
  );
}

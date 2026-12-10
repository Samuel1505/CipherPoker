/** Vignette + film grain overlays. Place inside a `relative` container. */
export function Atmosphere({ grain = true }: { grain?: boolean }) {
  return (
    <>
      <div aria-hidden="true" className="vignette pointer-events-none absolute inset-0" />
      {grain ? (
        <div aria-hidden="true" className="pointer-events-none absolute -inset-[10%] overflow-hidden">
          <div className="grain absolute inset-0" />
        </div>
      ) : null}
    </>
  );
}

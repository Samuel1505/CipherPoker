/** Deterministic decorative ciphertext handles (no randomness, so SSR/CSR agree). */
export function fakeHandle(seed: number): string {
  let x = (seed * 2654435761) >>> 0;
  const hex = () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x.toString(16).padStart(8, "0");
  };
  const a = hex();
  const b = hex();
  return `0x${a.slice(0, 4)}…${b.slice(-5)}`;
}

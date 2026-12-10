import { BaseError, UserRejectedRequestError } from "viem";

/** Turn any thrown value into a short, human-readable message. Never swallows the original: callers keep `cause`. */
export function describeError(e: unknown): string {
  if (e instanceof BaseError) {
    if (e.walk((x) => x instanceof UserRejectedRequestError)) return "You rejected the request in your wallet.";
    return e.shortMessage || e.message;
  }
  if (e instanceof Error) {
    if (/reject|denied|user rejected/i.test(e.message)) return "You rejected the request in your wallet.";
    return e.message;
  }
  return typeof e === "string" ? e : "Unknown error";
}

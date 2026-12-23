import type { Verdict } from "./types";

export const MISSES_FOR_HELP = 2;
export const SOFT_TO_OFFER_HELP = 3;
export const SOFT_FOR_HELP = 6;

export interface PointCount {
  /** `wrong` and `dont_know` */
  readonly misses: number;
  /** `unclear` and `ack_only` */
  readonly soft: number;
  /** Offer typing and human help. */
  readonly offerHelp: boolean;
  readonly status: "open" | "passed" | "needs_help";
}

export const NEW_POINT: PointCount = { misses: 0, soft: 0, offerHelp: false, status: "open" };

/** Counts one answer. Use the same count for a point's first version, follow-ups and retry. An ended point stays ended. */
export function countVerdict(count: PointCount, verdict: Verdict): PointCount {
  if (count.status !== "open") return count;
  switch (verdict) {
    case "correct":
      return { ...count, status: "passed" };
    // Asking about the terms is what a careful person does, so it costs nothing.
    case "question":
    case "follow_up":
      return count;
    case "wrong":
    case "dont_know": {
      const misses = count.misses + 1;
      return { ...count, misses, status: misses >= MISSES_FOR_HELP ? "needs_help" : "open" };
    }
    case "unclear":
    case "ack_only": {
      const soft = count.soft + 1;
      return { ...count, soft, offerHelp: soft >= SOFT_TO_OFFER_HELP, status: soft >= SOFT_FOR_HELP ? "needs_help" : "open" };
    }
  }
}

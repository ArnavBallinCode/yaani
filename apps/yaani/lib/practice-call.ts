// The practice call with a made-up loan agent. Code decides which questions a person asked. On /practice it hears from Sarvam Prism first.
import { isAsked, RULES, topicsIn } from "./practice-asked";

/** What someone should ask before they agree to a loan. */
export const ASKS = ["fee", "received", "total"] as const;
export type Ask = (typeof ASKS)[number];

/** The lines of the sample agreement that answer each question. */
export const SAMPLE_LINES: Readonly<Record<Ask, string>> = {
  fee: "A processing fee of Rs. 3,600, which is not refundable, will be deducted from the sanctioned amount before payment.",
  received: "The borrower will receive Rs. 76,400 in their bank account.",
  total: "The loan is repayable in 18 equated monthly instalments of Rs. 5,258 each, a total of Rs. 94,644.",
};
/** The same loan's small figures, which hide the big ones. */
export const SAMPLE_SMALL = { size: 80_000, instalment: 5_258, months: 18 } as const;

/** The longest line that anybody can type. */
export const MAX_LINE = 300;

/** The page hangs up a little before a minute, because Sarvam bills each minute that has started. */
export const CALL_SECONDS = 55;

/** Which of the three a line asks outright. */
export function asksIn(line: string): Ask[] {
  const topics = topicsIn(line);
  return ASKS.filter((ask) => isAsked(RULES[ask], topics));
}

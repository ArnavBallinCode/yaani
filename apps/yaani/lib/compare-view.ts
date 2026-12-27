// What the server tells the comparison page. Safe for the browser.
import type { Asked, SummaryLine, SummaryPoint } from "./summary-view";

export const MAX_TOLD = 3_000;

export interface Compared {
  /** The person's own words for what they were told. */
  readonly said: string;
  /** `different`: the paper says something else. `same`: it says so too. `missing`: no line of the paper settles it. */
  readonly verdict: "different" | "same" | "missing";
  /** The paper's own words. Empty when it says nothing about this. */
  readonly quotes: readonly string[];
  /** What those words mean. Null when that could not be said safely, and then the person reads the line itself. */
  readonly line: SummaryLine | null;
  /** True if a second model also read the paper and found nothing about this. */
  readonly twice?: boolean;
  /** What the character says about it. */
  readonly say: SummaryLine;
}

/** Something the person asked, answered from the paper alone. */
export interface Answer extends Asked {
  readonly say: SummaryLine;
}

/** What the schedule of a policy adds up to. Code worked it out. Amounts are in rupees. */
export interface Sums {
  readonly line: SummaryLine;
  readonly quotes: readonly string[];
  readonly yearly: number;
  readonly years: number;
  readonly total: number;
  /** Asks the person to say the total back, and what it says to a right answer and to any other. */
  readonly ask: SummaryLine;
  readonly right: SummaryLine;
  readonly again: SummaryLine;
}

/** The paper for somebody who may not know what to ask. */
export interface Whole {
  /** What anybody should know before they agree. The questions are ours, in the person's language. */
  readonly basics: readonly Answer[];
  /** Other lines that could cost money. */
  readonly points: readonly SummaryPoint[];
}

export interface Comparison {
  readonly points: readonly Compared[];
  readonly answers: readonly Answer[];
  /** Null unless the paper gives every figure that the sum needs. */
  readonly sums: Sums | null;
  /** True if the paper was too long and only its first part was read. */
  readonly partial: boolean;
}

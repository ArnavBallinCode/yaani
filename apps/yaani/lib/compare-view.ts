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

/** When a policy's money goes in and comes out, in years after it starts. */
export interface Timing {
  readonly line: SummaryLine;
  readonly quotes: readonly string[];
  readonly term: number;
  /** For how many years they pay, and how many times money comes back. */
  readonly pays: number;
  readonly gets: number;
  /** How many years after the start the first money comes. If not exact, it comes in the year before that. */
  readonly first: number;
  readonly isExact: boolean;
  /** The day that the paper gives for the start. */
  readonly start: string | null;
}

/** What a loan's money comes to and when it ends. Amounts are in rupees. */
export interface LoanTiming {
  readonly line: SummaryLine;
  readonly quotes: readonly string[];
  /** What reaches the bank. Null if the paper doesn't clearly say. */
  readonly got: number | null;
  readonly total: number;
  readonly cost: number;
  readonly months: number;
  /** The day that the paper gives for the first instalment. */
  readonly first: string | null;
}

/** Something more about the sum, with the paper's lines that it comes from. */
export interface SumNote {
  readonly line: SummaryLine;
  readonly quotes: readonly string[];
}
export interface BonusNote extends SumNote {
  /** Whether a rate is all that is missing, or could be changed, so that code can add the bonus up. */
  readonly takesRate: boolean;
}

/** What a policy's schedule or a loan's instalments add up to. Code worked it out. Amounts are in rupees. */
export interface Sums {
  readonly line: SummaryLine;
  readonly quotes: readonly string[];
  /** One payment, how many there are, and all of them together. */
  readonly each: number;
  readonly times: number;
  readonly total: number;
  /** When the money moves. Null where the paper leaves a doubt about that. */
  readonly when: Timing | null;
  /** Null for a policy. */
  readonly loan: LoanTiming | null;
  /** How much a policy's fixed money grows in a year. Null for a loan, or where less comes back than goes in. */
  readonly growth: SumNote | null;
  /** What could come on top of a policy's fixed money. Null if the paper gives no bonus. */
  readonly bonus: BonusNote | null;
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

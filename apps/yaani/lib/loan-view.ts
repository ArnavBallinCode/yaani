import type { LoanCost, LoanProblem } from "@yaani/core";
import type { SummaryLine } from "./summary-view";

export interface PricedLoan {
  readonly cost: LoanCost;
  /** What the figures mean, written by code and safe to read aloud. */
  readonly lines: readonly SummaryLine[];
}
export interface LoanRefused {
  readonly problem: LoanProblem;
}

/** A rate this close to what they were told is the same rate, give or take the rounding of instalments. */
export const SAME_RATE = 0.5;

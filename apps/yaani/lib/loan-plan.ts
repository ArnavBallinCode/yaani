// When a loan's money goes in and comes out, and where that leaves somebody after any number of instalments. Code works all of it out from
// the paper's own lines. Where they leave a doubt there is no answer here, because a wrong date or amount is worse than none.
import { loanCost } from "@yaani/core/server";
import { addMonths, type Day } from "./day";
import { extractLoan } from "./loan-extract";
import { datesBeside } from "./policy-plan";

/** Amounts are in paise. */
export interface LoanPlan {
  readonly each: number;
  readonly months: number;
  /** All the instalments together. */
  readonly total: number;
  readonly borrowed: number | null;
  /** What reaches the bank. */
  readonly received: number | null;
  /** What they pay beyond what reaches them, or beyond the loan if the paper doesn't clearly say what reaches them. */
  readonly cost: number;
  /** The yearly rate on what reaches them, in percent. Null if that amount is not clear. */
  readonly rate: number | null;
  /** The day of the first instalment, if the paper gives one. */
  readonly first: Day | null;
  /** True if the paper says that the interest rate can change, and the instalments with it. */
  readonly isFloating: boolean;
  readonly quotes: { readonly pays: readonly string[]; readonly gets: readonly string[] };
}

const paise = (rupees: number) => Math.round(rupees * 100);
const unique = (lines: readonly string[]) => [...new Set(lines)];

const PAYMENT = String.raw`(?:EMI|EPI|(?:Monthly[ \t]+)?Install?ment|Repayment)`;
const beside = (order: string, also: string) => String.raw`(?:(?:Date[ \t]+of[ \t]+(?:the[ \t]+)?)?${order}[ \t]+${PAYMENT}(?:[ \t]+(?:Due[ \t]+)?(?:Date|on))?|${PAYMENT}[ \t]+${also}[ \t]+Date)`;
function firstOf(paper: string, months: number): Day | null {
  const [starts, ends] = [datesBeside(paper, beside("First", "(?:Start|Commencement)")), datesBeside(paper, beside("(?:Last|Final)", "End"))];
  const [first] = starts;
  return first && starts.length === 1 && ends.every((end) => end === addMonths(first, months - 1)) ? first : null;
}

export function loanPlan(paper: string): LoanPlan | null {
  const { borrowed, received, months, instalment } = extractLoan(paper);
  const reaches = received ?? borrowed;
  // Other things are paid monthly too. Without money that somebody borrows, it is not a loan.
  if (!months || !instalment || !reaches) return null;
  const cost = loanCost({ borrowed: (borrowed ?? reaches).value, received: reaches.value, instalment: instalment.value, months: months.value });
  if (typeof cost === "string") return null;
  return {
    each: paise(instalment.value), months: months.value, total: paise(cost.paid), cost: paise(cost.cost), rate: received ? cost.rate : null,
    borrowed: borrowed ? paise(borrowed.value) : null, received: received ? paise(received.value) : null,
    first: firstOf(paper, months.value), isFloating: /\bfloating\b|\bvariable (?:interest )?rate\b|\brepo rate\b/i.test(paper),
    quotes: { pays: unique([instalment.line, months.line]), gets: unique([borrowed, received].flatMap((found) => (found ? [found.line] : []))) },
  };
}

/** How many instalments have come due by the end of a day. */
export const dueBy = ({ months }: LoanPlan, first: Day, day: Day): number =>
  Array.from({ length: months }, (_, i) => addMonths(first, i)).filter((due) => due <= day.slice(0, due.length)).length;

export function standingAfter({ each, months }: LoanPlan, instalments: number) {
  const done = Math.min(instalments, months);
  return { done, paid: each * done, left: months - done, owed: each * (months - done) };
}

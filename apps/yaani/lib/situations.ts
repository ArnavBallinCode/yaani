// Four made-up offers to practise with. Sarvam Cowork drafted these lines for the agent. The figures and the sample terms are ours.
import { money } from "./own-offer";
import type { Small } from "./practice-agent";
import { ONCE, PHONE, type Hidden, type Rule } from "./practice-asked";
import type { SummaryLang } from "./summary-view";
import lines from "./situation-lines.json";

export const SITUATIONS = ["loan_app", "gold", "phone", "insurance"] as const;
export type SituationId = (typeof SITUATIONS)[number];

interface Situation {
  readonly company: string;
  /** In the order of Cowork's answer1, answer2 and answer3. */
  readonly asks: readonly [Hidden, Hidden, Hidden];
  /** Only where the usual rule for a question doesn't fit. */
  readonly rules?: Partial<Readonly<Record<Hidden, Rule>>>;
  /** The figures the agent gives freely. */
  readonly small: Small;
  /** What goes into the gaps in Cowork's lines. */
  readonly gaps: Readonly<Record<string, string>>;
  readonly terms: Partial<Readonly<Record<Hidden, string>>>;
}

/** The space can't break, so an amount stays on one line. */
const printed = (rupees: number) => `Rs.\u00a0${rupees.toLocaleString("en-IN")}`;

function loanApp(): Situation {
  const [loan, fee, total, days] = [10_000, 1_800, 11_200, 30];
  const received = loan - fee;
  return {
    company: "Jaldi Sample Credit", asks: ["fee", "received", "total"], rules: { total: ONCE }, small: { size: loan, days, isOnce: true },
    gaps: { loan: money(loan), fee: money(fee), received: money(received), total: money(total), days: String(days) },
    terms: {
      fee: `A processing fee of ${printed(fee)} will be deducted before the loan is paid out.`,
      received: `The borrower will receive ${printed(received)} in their bank account.`,
      total: `The borrower must repay ${printed(total)} within ${days} days.`,
    },
  };
}

function gold(): Situation {
  const [loan, total, months, days] = [60_000, 66_600, 6, 7];
  return {
    company: "Kesar Sample Gold Loans", asks: ["total", "missed", "returned"], rules: { total: ONCE }, small: { size: loan, months, isOnce: true },
    gaps: { loan: money(loan), total: money(total), months: String(months), days: String(days) },
    terms: {
      total: `The borrower must repay ${printed(total)} at the end of ${months} months.`,
      missed: "If the borrower does not repay on time, the lender may give notice and sell the pledged gold.",
      returned: `The pledged gold will be returned within ${days} working days of full repayment.`,
    },
  };
}

function phone(): Situation {
  const [price, instalment, months, fee] = [17_200, 3_000, 6, 499];
  const total = instalment * months + fee;
  return {
    company: "Tara Sample Mobiles", asks: ["fee", "total", "price"], rules: { total: PHONE }, small: { instalment, months },
    gaps: { price: money(price), fee: money(fee), total: money(total), months: String(months) },
    terms: {
      fee: `A processing fee of ${printed(fee)} is payable with the first instalment.`,
      total: `The buyer pays ${months} monthly instalments of ${printed(instalment)} and the processing fee, ${printed(total)} in all.`,
      price: `The price of the phone for full payment in cash is ${printed(price)}.`,
    },
  };
}

function insurance(): Situation {
  const [loan, premium] = [100_000, 4_200];
  const received = loan - premium;
  return {
    company: "Neel Sample Finance", asks: ["premium", "choice", "received"], small: { size: loan },
    gaps: { loan: money(loan), premium: money(premium), received: money(received) },
    terms: {
      premium: `An insurance premium of ${printed(premium)} will be deducted from the loan amount.`,
      choice: "Insurance is optional. The loan does not depend on it.",
      received: `The borrower will receive ${printed(received)} in their bank account.`,
    },
  };
}

export const situations: Readonly<Record<SituationId, Situation>> = { loan_app: loanApp(), gold: gold(), phone: phone(), insurance: insurance() };

/** One of Cowork's lines, with our figures in its gaps. */
export function lineOf(id: SituationId, lang: SummaryLang, line: keyof (typeof lines)["gold"]["en"]): string {
  return lines[id][lang][line].replace(/\{(\w+)\}/g, (_, gap: string) => {
    const value = situations[id].gaps[gap];
    if (value === undefined) throw new Error(`${id} has nothing for {${gap}}`);
    return value;
  });
}

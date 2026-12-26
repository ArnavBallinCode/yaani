// The questions the examiner is let loose on: the sample checks in every language, and one of each kind the portal makes.
import { buildDoc, linesOf, type CheckDoc, type Clause } from "../packages/core/src/server";
import type { CheckStep, Lang } from "../packages/core/src/types";
import { sampleDoc } from "../apps/yaani/lib/docs";

/** A made-up company. */
const TERMS = `1. Fees. The fee is Rs. 1,200 per month. A joining fee of Rs. 500 is paid once.
2. Late payment. Rs. 350 is payable for every payment not received by its due date.
3. Leaving early. The minimum period is 12 months. A member who leaves earlier pays 40% of the fees for the remaining months.
4. Equipment loan. The sanctioned amount is Rs. 50,000. A processing fee of Rs. 2,500 will be deducted before the money is paid out.
5. Transfers. A charge of 3% of the amount applies to a transfer.`;

const figure = (words: string, value: number) => ({ line: linesOf(TERMS).find((line) => line.includes(words))!, value });
const CLAUSES: Readonly<Record<string, Clause>> = {
  each_time: { kind: "each_time", event: "missed_payment", figures: { charge: figure("Rs. 350", 350) } },
  repeats: { kind: "repeats", period: "month", figures: { price: figure("Rs. 1,200", 1200), start: figure("Rs. 500", 500) } },
  leave_early: { kind: "leave_early", figures: { share: figure("40%", 40), price: figure("Rs. 1,200", 1200), term: figure("12 months", 12) } },
  cut_first: { kind: "cut_first", figures: { total: figure("Rs. 50,000", 50_000), fee: figure("Rs. 2,500", 2500) } },
  percent: { kind: "percent", figures: { share: figure("3%", 3) } },
};

export interface Examined {
  readonly doc: CheckDoc;
  readonly step: CheckStep;
  readonly langs: readonly Lang[];
}
const only = (doc: CheckDoc, id: string, langs: readonly Lang[]): Examined => ({
  doc, langs, step: doc.fixture.steps.find((step): step is CheckStep => step.kind === "check" && step.id === id)!,
});
const made = (kind: string, langs: readonly Lang[]): Examined => only(buildDoc({ id: "exam", company: "Neela Centre", terms: TERMS, clauses: [CLAUSES[kind]!] }), "c1.check", langs);

export const EXAMINED: Readonly<Record<string, Examined>> = {
  "loan.check1": only(sampleDoc("udaan-loan-v1"), "check1", ["en", "hi", "mr"]),
  "loan.check2": only(sampleDoc("udaan-loan-v1"), "check2", ["en", "hi", "mr"]),
  "gym.check1": only(sampleDoc("dumroo-gym-v1"), "check1", ["en", "hi", "mr"]),
  "portal.each_time": made("each_time", ["en", "hi"]),
  "portal.repeats": made("repeats", ["mr"]),
  "portal.leave_early": made("leave_early", ["en"]),
  "portal.cut_first": made("cut_first", ["hi"]),
  "portal.percent": made("percent", ["mr"]),
};

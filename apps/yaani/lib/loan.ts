// Prices a loan and says what the figures mean. Code writes every word here, so there is nothing for a model to get wrong.
import type { Loan } from "@yaani/core";
import { loanCost } from "@yaani/core/server";
import { loanText, money } from "./loan-text";
import { SAME_RATE, type LoanRefused, type PricedLoan } from "./loan-view";
import { ServiceError } from "./service";
import { line } from "./summary";
import { SUMMARY_LANGS, type SummaryLang } from "./summary-view";

const number = (value: unknown): number => {
  if (typeof value !== "number") throw new ServiceError("bad_request", 400);
  return value;
};
const optional = (value: unknown) => (value === undefined || value === null ? undefined : number(value));

export function priceLoan(input: Record<string, unknown>): PricedLoan | LoanRefused {
  const { lang } = input;
  if (!SUMMARY_LANGS.includes(lang as SummaryLang)) throw new ServiceError("bad_request", 400);
  const loan: Loan = {
    borrowed: number(input.borrowed), received: number(input.received), instalment: number(input.instalment), months: number(input.months),
    told: optional(input.told), listed: optional(input.listed),
  };
  const cost = loanCost(loan);
  if (typeof cost === "string") return { problem: cost };
  const t = loanText[lang as SummaryLang].lines;
  const { fair, unlisted } = cost;
  const said = [
    { title: t.total.title, text: t.total.text(money(cost.paid), money(loan.received), money(cost.cost)) },
    ...(cost.cut > 0 ? [{ title: t.cut.title, text: t.cut.text(money(cost.cut), money(loan.borrowed)) }] : []),
    ...(unlisted ? [{ title: t.unlisted.title, text: t.unlisted.text(money(unlisted)) }] : []),
    // A few rupees either way is only the instalment being rounded.
    ...(fair && fair.extra > loan.months ? [{ title: t.extra.title, text: `${t.extra.text(String(loan.told), money(fair.instalment), money(loan.instalment), money(fair.extra))}${fair.isFlat ? ` ${t.flat}` : ""}` }] : []),
    ...(loan.told !== undefined && cost.rate > loan.told + SAME_RATE ? [{ title: t.rate.title, text: t.rate.text(String(cost.rate), String(loan.told)) }] : []),
  ];
  return { cost, lines: said.map(({ title, text }) => line(lang as SummaryLang, title, text)) };
}

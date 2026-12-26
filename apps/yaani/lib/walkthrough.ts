import { loanFixture } from "@yaani/core/server";
import { compareOffers } from "./offers";
import { money } from "./loan-text";
import type { SummaryLang } from "./summary-view";

export function walkthrough(lang: SummaryLang) {
  const { facts, scripts } = loanFixture;
  const same = { borrowed: facts.amount.value, received: facts.received.value };
  const a = { ...same, instalment: facts.instalment.value, months: facts.months.value };
  const b = { ...same, instalment: 4200, months: 24 };
  const prices = compareOffers({ a, b, lang });
  const quotes = [
    facts.amount.quotes[0].text,
    facts.fee.quotes[0].text,
    "A · " + facts.instalment.quotes[0].text,
    "B · Net disbursed amount: " + money(b.received) + "\nEMI: " + money(b.instalment) + "\nTerm: " + b.months + " months",
  ];
  const schedules = [prices.a, prices.b].map(o => ({
    monthly: money(o.instalment) + " × " + o.months,
    paid: money(o.paid),
    cost: money(o.paid) + " − " + money(o.received) + " = " + money(o.cost),
  }));
  const description = scripts["loan.reveal_wrong"].text[lang];
  const conclusion = prices.summary.text;
  const report = [
    "Yaani · Udaan Sample Finance · Fictional example", description, ...quotes,
    ...schedules.map((s, i) => (i ? "B" : "A") + " · " + s.monthly + " = " + s.paid + "\n" + s.cost),
    conclusion,
  ].join("\n\n");
  return { description, quotes, schedules, conclusion, report, cheaper: prices.a.cost < prices.b.cost ? "A" : "B" };
}

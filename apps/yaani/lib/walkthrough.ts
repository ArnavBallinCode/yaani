import type { Quote } from "@yaani/core";
import { loanFixture } from "@yaani/core/server";
import { compareOffers } from "./offers";
import { money } from "./loan-text";
import type { SummaryLang } from "./summary-view";

export function walkthrough(lang: SummaryLang) {
  const { facts, scripts, terms } = loanFixture;
  const same = { borrowed: facts.amount.value, received: facts.received.value };
  const a = { ...same, instalment: facts.instalment.value, months: facts.months.value };
  const b = { ...same, instalment: 4200, months: 24 };
  const prices = compareOffers({ a, b, lang });
  if (!prices.delta) throw new Error("The walkthrough needs equal payouts and different costs");
  const offer = { en: "Offer", hi: "ऑफ़र", mr: "ऑफर" }[lang];
  function source({ text, start }: Quote) {
    const number = terms.slice(0, start).split("\n").length;
    const line = { en: "Line", hi: "पंक्ति", mr: "ओळ" }[lang];
    return { label: `${offer} A · ${line} ${number}`, text };
  }
  const sources = {
    amount: source(facts.amount.quotes[0]),
    fee: source(facts.fee.quotes[0]),
    repayment: source(facts.instalment.quotes[0]),
    alternative: {
      label: { en: "Offer B · Sample terms", hi: "ऑफ़र B · नमूना शर्तें", mr: "ऑफर B · नमुना अटी" }[lang],
      text: `Net disbursed amount: ${money(b.received)}\nEMI: ${money(b.instalment)}\nTerm: ${b.months} months`,
    },
  };
  const schedules = [prices.a, prices.b].map(o => ({
    monthly: money(o.instalment) + " × " + o.months,
    paid: money(o.paid),
    cost: money(o.paid) + " − " + money(o.received) + " = " + money(o.cost),
  }));
  const description = scripts["loan.reveal_wrong"].text[lang];
  const conclusion = prices.summary.text;
  const report = [
    "Yaani · Udaan Sample Finance · Fictional example", description,
    ...Object.values(sources).map(({ label, text }) => label + "\n" + text),
    ...schedules.map((s, i) => (i ? "B" : "A") + " · " + s.monthly + " = " + s.paid + "\n" + s.cost),
    conclusion,
  ].join("\n\n");
  return {
    description, sources, schedules, conclusion, report,
    borrowed: money(a.borrowed), received: money(a.received), fee: money(facts.fee.value),
    cheaper: prices.delta > 0 ? "A" : "B", difference: money(Math.abs(prices.delta)),
  };
}

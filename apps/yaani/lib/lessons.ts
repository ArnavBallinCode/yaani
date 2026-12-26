// Server only. Build each fictional offer, its answer and the signed explanation from the same figures.
import { loanFixture } from "@yaani/core/server";
import { money } from "./loan-text";
import { compareOffers } from "./offers";
import { payLater } from "./savings";
import { line } from "./summary";
import type { SummaryLang } from "./summary-view";

export function lessons(lang: SummaryLang) {
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const { facts, scripts } = loanFixture;
  const borrowed = facts.amount.value, deduction = facts.fee.value;
  const received = borrowed - deduction;
  const { a, b, delta, summary } = compareOffers({
    a: { borrowed, received, instalment: facts.instalment.value, months: facts.months.value },
    b: { borrowed, received, instalment: 4200, months: 24 },
    lang,
  });
  const price = 17_200, monthly = 3000, count = 6;
  const cash = payLater(price, 0, 0, monthly, count);
  if (!cash || delta === null || delta <= 0 || b.instalment >= a.instalment || cash.difference <= 0) {
    throw new Error("Check the sample amounts before showing the lessons");
  }
  const extra = money(cash.difference);
  const feeTitle = tr("Upfront fee", "पहले कटने वाली फ़ीस", "आधी कापलेली फी");
  const cashTitle = tr("Cash discount", "नकद छूट", "रोख सवलत");
  return [
    {
      id: "fee", name: feeTitle,
      question: tr("How much reaches your bank?", "खाते में कितने पैसे आएँगे?", "खात्यात किती पैसे येतील?"),
      quotes: [facts.amount.quotes[0].text, facts.fee.quotes[0].text],
      choices: [money(borrowed), money(received)], answer: money(received),
      working: [`${money(borrowed)} − ${money(deduction)} = ${money(received)}`],
      explanation: line(lang, feeTitle, scripts["loan.reveal_wrong"].text[lang]),
      href: "/demo/loan", action: tr("Try the loan", "लोन का उदाहरण आज़माएँ", "कर्जाचे उदाहरण पाहा"),
    },
    {
      id: "emi", name: tr("Smaller EMI", "छोटी किस्त", "छोटा हप्ता"),
      question: tr("Which loan costs less over the full term?", "पूरी अवधि में किस लोन का खर्च कम है?", "पूर्ण मुदतीत कोणते कर्ज कमी खर्चाचे आहे?"),
      quotes: [a, b].map((offer) => `Net disbursed amount: ${money(offer.received)}\nEMI: ${money(offer.instalment)}\nTerm: ${offer.months} months`),
      choices: ["A", "B"], answer: a.cost < b.cost ? "A" : "B",
      working: [`A · ${money(a.instalment)} × ${a.months} = ${money(a.paid)}`,
        `B · ${money(b.instalment)} × ${b.months} = ${money(b.paid)}`,
        `${money(b.paid)} − ${money(a.paid)} = ${money(delta)}`],
      explanation: summary,
      href: "/offers?sample=1", action: tr("Compare both offers", "दोनों प्रस्तावों की तुलना करें", "दोन्ही प्रस्तावांची तुलना करा"),
    },
    {
      id: "cash", name: cashTitle,
      question: tr("How much extra does “no-cost” EMI cost here?", "यहाँ “नो कॉस्ट” किस्त में कितना ज़्यादा देना होगा?", "इथे “नो कॉस्ट” हप्त्यांनी किती जास्त द्यावे लागतील?"),
      quotes: [`Cash price after discount: ${money(price)}.`, `“No-cost” EMI: ${count} payments of ${money(monthly)}. No deposit or fees. Cash discount excluded.`],
      choices: [money(0), extra], answer: extra,
      working: [`${money(monthly)} × ${count} = ${money(cash.paid)}`, `${money(cash.paid)} − ${money(price)} = ${extra}`],
      explanation: line(lang, cashTitle, tr(
        `Even without interest, you pay ${extra} more in instalments because you lose the cash discount.`,
        `ब्याज नहीं है, फिर भी नकद छूट न मिलने से किस्तों में ${extra} ज़्यादा लगते हैं।`,
        `व्याज नसले तरी रोख सवलत मिळत नसल्याने हप्त्यांनी ${extra} जास्त द्यावे लागतात.`,
      )),
      href: "/lens", action: tr("Check a purchase", "खरीद की लागत जाँचें", "खरेदीचा खर्च तपासा"),
    },
  ] as const;
}
export type Lessons = ReturnType<typeof lessons>;

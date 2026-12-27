// Questions about a loan's dates and money need sums, and a model may not do one. Where the paper's own lines have every figure, code works
// the answer out. Prism only tells what was asked. Null if it was something else, such as a late charge, or if the paper leaves a doubt.
import { readAmounts } from "@yaani/core";
import { ASKS_WHEN, TODAY, type Clock } from "./ask-schedule";
import { dayIn, isBareDay } from "./day";
import { loanPlan, type LoanPlan } from "./loan-plan";
import { loanPlanText } from "./loan-plan-text";
import { askFirst, sayAfter, sayAllDates, sayCost, sayEach, sayEnds, sayReaches, sayTotal, sayUpTo } from "./loan-say";
import type { When } from "./plan-say";
import type { Sarvam } from "./sarvam";
import { line } from "./summary";
import type { Asked, SummaryLang } from "./summary-view";

/** What code can work out. */
const OURS = {
  ends: "When the loan ends, when the last instalment is, or for how long they have to pay.",
  emi: "How much they pay each month.",
  total: "How much they pay back in all.",
  gets: "How much money reaches their bank account, or how much is cut before it comes.",
  cost: "How much extra the loan costs them over what they get, in rupees or as a real yearly cost with the fees counted.",
  by: "How much they will have paid by a time that they name, such as after 6 months, or until today.",
  left: "How many instalments or how much money is still left to pay.",
  began: "Nothing. It only says on which date the first instalment is or the loan started.",
} as const;
export type WantedOfLoan = keyof typeof OURS;
/** What needs the paper to be read. */
const NOT_OURS = {
  interest: "The interest rate that the paper gives, or how interest is charged.",
  late: "What happens if an instalment is late or missed.",
  close: "Paying the loan back early, or closing it before the end.",
  cancel: "How, or within how many days, to cancel the loan.",
  change: "Whether the instalment, the date or the number of months can be changed.",
  extra: "Something about documents, insurance, a guarantor, what they pledge, tax or other charges.",
  other: "Anything else, such as whether the lender is safe or whom to call.",
} as const;
const OPTIONS = { ...OURS, ...NOT_OURS };
type Odds = Partial<Record<keyof typeof OPTIONS, number>>;

const SURE = 0.5;
/** Two of ours can share the odds, such as each month and in all. Either is then better than none, if it is surely one of ours. */
const LIKELIEST = 0.3;
const SURELY_OURS = 0.7;

/** Sums that count on every instalment being paid on time would mislead here, so the paper has to answer. */
const OFF_PLAN = /\b(?:late|miss(?:ed|es|ing)?|skip(?:ped)?|bounced?|default|penalty|early|earlier|prepay\w*|pre-pay\w*|foreclos\w*|clos(?:e|ed|ing)|jaldi|band)\b|चूक|चुक (?:ग|ज)|देर|उशीर|उशिर|बाउंस|बाऊंस|जल्दी|लवकर|समय से पहले|वेळेआधी|बंद/iu;
const FIRST = /\b(?:first|1st|pehli|pahli)\b|पहली|पहिल/iu;
const REST = /\b(?:left|remain\w*|pending|still|more|ba+ki)\b|बाक\u093c?ी|शेष|उरल/iu;
const NAMES_FEE = /\b(?:fees?|charges?)\b|फ\u093c?ीस|फी(?![\p{L}\p{M}])|चार्ज/iu;
const RANGE = /\d\s*(?:-|–|or|to|या|से|ते|किंवा)\s*\d+\s*(?:months?|years?|emis?|mahine|saal|महीने|महिने|साल|वर्ष|किस्त|हप्त)/iu;

/** How many instalments somebody named: "after 6 months", "after 1 year and 6 months", "after the 7th EMI". */
export function monthsIn(question: string, lang: SummaryLang): number | null {
  if (RANGE.test(question)) return null;
  const counted = readAmounts(question, lang).filter(({ unreadable }) => !unreadable);
  const of = (...units: readonly string[]) => [...new Set(counted.filter(({ unit }) => units.includes(unit)).map(({ value }) => value))];
  const placed = [...question.matchAll(/(?<![\d,.])(\d{1,3})(?:st|nd|rd|th|वीं|वें|वी|वा|व्या)\s*(?:month|emi|install?ment|महीने|महिन|किस्त|किश्त|हप्त)/giu)].map((match) => Number(match[1]));
  const [months, years] = [[...new Set([...of("months", "instalments"), ...placed])], of("years")];
  if (months.length > 1 || years.length > 1 || months.length + years.length === 0) return null;
  const all = (months[0] ?? 0) + (years[0] ?? 0) * 12;
  return Number.isInteger(all) && all > 0 ? all : null;
}

/** What was asked. The odds are Prism's, and code corrects what the words themselves settle. */
export function wantedOfLoan(odds: Odds, question: string, lang: SummaryLang): WantedOfLoan | null {
  if (OFF_PLAN.test(question)) return null;
  const best = (Object.keys(OURS) as WantedOfLoan[]).toSorted((a, b) => (odds[b] ?? 0) - (odds[a] ?? 0))[0]!;
  const chance = odds[best] ?? 0;
  const others = Object.keys(NOT_OURS).reduce((sum, name) => sum + (odds[name as keyof Odds] ?? 0), 0);
  if (chance < SURE && (chance < LIKELIEST || 1 - others < SURELY_OURS)) return null;
  // One form for a letter with a dot below, however it was typed.
  const words = question.normalize("NFC");
  // The paper may say when the money comes, or what one fee is. The amount that comes, or the whole cost, would be the wrong answer.
  if ((best === "gets" && ASKS_WHEN.test(words)) || (best === "cost" && NAMES_FEE.test(words))) return null;
  const isTimed = monthsIn(question, lang) !== null || TODAY.test(question);
  // A time makes it a question about that time, and without one there is no "by then".
  if (best === "total" && isTimed) return "by";
  // "For how many months do I pay?" is about the whole loan, not about what is left of it.
  if (best === "left" && !isTimed && !REST.test(words)) return "ends";
  return best === "by" && !isTimed && dayIn(question, lang) === null ? "total" : best;
}

function upTo(plan: LoanPlan, question: string, { start, today }: When, isLeft: boolean, lang: SummaryLang): string | null {
  const months = monthsIn(question, lang);
  if (months !== null) return sayAfter(plan, months, lang);
  // A date beside "first" is when it began, and the question is then about today.
  const named = TODAY.test(question) || FIRST.test(question) ? null : dayIn(question, lang);
  if (!named && !isLeft && !TODAY.test(question)) return null;
  return start ? sayUpTo(plan, start, named ?? today, today, lang) : askFirst(plan, lang);
}

function answerTo(wanted: WantedOfLoan, plan: LoanPlan, question: string, when: When, lang: SummaryLang): { readonly text: string | null; readonly quotes: readonly string[] } {
  const { pays, gets } = plan.quotes;
  switch (wanted) {
    case "emi": return { text: sayEach(plan, lang), quotes: pays };
    case "total": return { text: sayTotal(plan, lang), quotes: pays };
    case "gets": return { text: sayReaches(plan, lang), quotes: gets };
    case "cost": return { text: sayCost(plan, lang), quotes: [...new Set([...gets, ...pays])] };
    case "ends": return { text: sayEnds(plan, when, lang), quotes: pays };
    case "began": return { text: when.start ? sayAllDates(plan, { ...when, start: when.start }, lang) : sayEnds(plan, when, lang), quotes: pays };
    case "by":
    case "left": return { text: upTo(plan, question, when, wanted === "left", lang), quotes: pays };
  }
}

export async function fromLoan(sarvam: Sarvam, text: string, question: string, lang: SummaryLang, clock: Clock): Promise<Asked | null> {
  const plan = loanPlan(text);
  if (!plan) return null;
  const isBare = isBareDay(question, lang);
  const wanted = isBare ? "began" : wantedOfLoan(await sarvam.pick({ question }, "A customer asks this about their loan. What do they want to know?", OPTIONS), question, lang);
  if (!wanted) return null;
  // Money often comes a month before the first instalment, so another date is not taken for it. A year alone can't give the month.
  const said = isBare || FIRST.test(question) ? dayIn(question, lang) : null;
  const known = [plan.first, said, clock.start].find((day) => day && day.length >= 7) ?? null;
  const { text: words, quotes } = answerTo(wanted, plan, question, { today: clock.today, start: known }, lang);
  if (!words) return null;
  return { question, quotes, line: line(lang, loanPlanText[lang].titles[wanted], words), outcome: "answered", ...(said && said.length >= 7 ? { start: said } : {}) };
}

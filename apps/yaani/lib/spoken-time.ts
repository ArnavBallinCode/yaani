// How long, or until when, somebody says: "12 years", "after the 7th EMI", "till 2031". Safe for the browser.
import { readAmounts } from "@yaani/core";
import { dayIn } from "./day";
import type { SummaryLang } from "./summary-view";

/** The last year that a date can have here. A larger number is money. */
const MAX_YEAR = 2069;
const YEAR_RANGE = /\d\s*(?:-|–|or|to|या|से|ते|किंवा)\s*\d+\s*(?:years?|saal|साल|वर्ष)/iu;
/** How many years somebody named: "after 5 years", "पाँच साल बाद", "in the 7th year". */
export function yearsIn(question: string, lang: SummaryLang): number | null {
  if (YEAR_RANGE.test(question)) return null;
  const counted = readAmounts(question, lang).filter(({ unit, unreadable }) => unit === "years" && !unreadable).map(({ value }) => value);
  const placed = [...question.matchAll(/\b(\d{1,2})(?:st|nd|rd|th|वें|वे|व्या)?\s*(?:policy\s+)?(?:years?|saal|साल|वर्ष)/giu)].map((match) => Number(match[1]));
  const found = [...new Set([...counted, ...placed])];
  return found.length === 1 && Number.isInteger(found[0]) && found[0]! > 0 ? found[0]! : null;
}

const MONTH_RANGE = /\d\s*(?:-|–|or|to|या|से|ते|किंवा)\s*\d+\s*(?:months?|years?|emis?|mahine|saal|महीने|महिने|साल|वर्ष|किस्त|हप्त)/iu;

/** How many instalments somebody named: "after 6 months", "after 1 year and 6 months", "after the 7th EMI". */
export function monthsIn(question: string, lang: SummaryLang): number | null {
  if (MONTH_RANGE.test(question)) return null;
  const counted = readAmounts(question, lang).filter(({ unreadable }) => !unreadable);
  const of = (...units: readonly string[]) => [...new Set(counted.filter(({ unit }) => units.includes(unit)).map(({ value }) => value))];
  const placed = [...question.matchAll(/(?<![\d,.])(\d{1,3})(?:st|nd|rd|th|वीं|वें|वी|वा|व्या)\s*(?:month|emi|install?ment|महीने|महिन|किस्त|किश्त|हप्त)/giu)].map((match) => Number(match[1]));
  const [months, years] = [[...new Set([...of("months", "instalments"), ...placed])], of("years")];
  if (months.length > 1 || years.length > 1 || months.length + years.length === 0) return null;
  const all = (months[0] ?? 0) + (years[0] ?? 0) * 12;
  return Number.isInteger(all) && all > 0 ? all : null;
}

const IS_ASKING = /[?？]|\b(?:how|when|what|which|why|kitna|kitne|kitni|kab|kya)\b|कितन|कब|क्या|कौन|किती|कधी|केव्हा|काय/iu;
/** Whether somebody who was asked for an amount gave only a time. A question is not an answer. */
export function saysTime(words: string, lang: SummaryLang): boolean {
  if (IS_ASKING.test(words)) return false;
  const day = dayIn(words, lang);
  const amounts = readAmounts(words, lang).filter(({ unit }) => unit === "INR" || unit === "none");
  // A date with slashes or dots is several numbers to a reader of amounts.
  if (day) return amounts.every(({ unit, value }) => unit === "none" && value <= MAX_YEAR);
  return amounts.length === 0 && (yearsIn(words, lang) ?? monthsIn(words, lang)) !== null;
}

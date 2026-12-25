import type { Loan } from "@yaani/core";
export type Scenario = "miss" | "close" | "waive" | "extend";
export function intent(question: string) {
  const matches = (
    [
      ["miss", /miss|late|skip|चूक|छूट|देरी|नहीं भर|नहीं चुका|उशीर|थक|चुकल/i],
      ["close", /clos|foreclos|early|prepay|repay after|जल्दी|बंद|आधी|लवकर/i],
      ["waive", /waiv|remov|माफ|हटा|काढ/i],
      ["extend", /extend|longer|tenure|बढ़|बढ|वाढ/i],
    ] as const
  ).filter(([, regex]) => regex.test(question));
  return matches.length === 1 ? matches[0]![0] : null;
}
const paise = (n: number) => Math.round(n * 100);
export function simulate(o: Loan, mode: Scenario, count: number | null, amount: number | null) {
  if (amount === null || !Number.isFinite(amount) || amount <= 0 || amount > 1e9 || paise(amount) / 100 !== amount)
    return null;
  const fee = paise(amount),
    emi = paise(o.instalment),
    net = paise(o.received),
    before = emi * o.months - net;
  let change = 0;
  if (mode === "waive") {
    if (fee > paise(o.borrowed) - net) return null;
    change = -fee;
  } else {
    if (count === null || !Number.isInteger(count) || count < 1 || count > 480) return null;
    if (mode === "miss" && count <= o.months) change = count * fee;
    else if (mode === "close" && count < o.months) change = fee - (o.months - count) * emi;
    else if (mode === "extend" && count > o.months) change = fee * count - emi * o.months;
    else return null;
  }
  if (before + change < 0) return null;
  return { before: before / 100, after: (before + change) / 100, change: change / 100 };
}

import { readAmounts } from "@yaani/core";
import type { SummaryLang } from "./summary-view";
import { readLoanInput } from "./loan-input";

// Never treat a rupee amount, fraction, alternative or relative extension as a term.
export function suggestedCount(text: string, lang: SummaryLang) {
  if (/[₹%\-]|[.,]\d|\b(?:rupees?|more|extra|by|or|rs)\b|रुप|अतिरिक्त|या |किंवा/u.test(text.toLowerCase())) return "";
  const numbers = readAmounts(text, lang);
  if (numbers.length !== 1) return "";
  const n = numbers[0]!;
  return !n.unreadable && Number.isInteger(n.value) && n.value > 0 && n.value <= 480 ? String(n.value) : "";
}

export function fixedPenalty(paper: string) {
  const candidates = paper.split(/\r?\n/).filter((l) => /late (?:charge|fee)|missed instal|due date|penalt/i.test(l));
  if (candidates.length !== 1) return null;
  const line = candidates[0]!;
  const m = /^\s*late (?:charge|fee):\s*((?:₹|Rs\.?)?\s*[\d,]+(?:\.\d{1,2})?) per missed instal{1,2}ment\.?\s*$/i.exec(
    line,
  );
  const amount = m && readLoanInput(m[1]!, "en", "received");
  return amount && amount > 0 ? { line, amount } : null;
}

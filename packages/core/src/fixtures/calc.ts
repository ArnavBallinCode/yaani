import type { Localized, Pointer, Quote, Script } from "../types";

const indian = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

/** 150000 -> "1,50,000" */
export const formatNumber = (value: number): string => indian.format(value);
/** 76400 -> "₹76,400" */
export const rupees = (value: number): string => `₹${formatNumber(value)}`;

/** Every line is a draft until a fluent speaker has read it aloud. */
export const draft = (en: string, hi: string, mr: string): Script => ({ text: { en, hi, mr } satisfies Localized, reviewed: false });

/** Finds the one place `text` occurs in `terms`. Throws if it is missing or ambiguous. */
export function locateQuote(terms: string, text: string): Quote {
  const start = text === "" ? -1 : terms.indexOf(text);
  if (start === -1) throw new Error(`Quote is not in the terms: "${text}"`);
  if (terms.indexOf(text, start + 1) !== -1) throw new Error(`Quote occurs more than once: "${text}"`);
  return { text, start, end: start + text.length };
}

/** Points at words in the terms while a line is spoken. The words must occur exactly once. */
export function pointAt(terms: string, at: Pointer["at"], words: string, mark: Pointer["mark"], note: string | Localized): Pointer {
  locateQuote(terms, words);
  return { at, words, mark, note: typeof note === "string" ? { en: note, hi: note, mr: note } : note };
}

export const percentOf = (percent: number, amount: number): number => (amount * percent) / 100;

/** Equal monthly instalment on a reducing balance, to the nearest rupee. */
export function monthlyInstalment(principal: number, yearlyPercent: number, months: number): number {
  const rate = yearlyPercent / 100 / 12;
  return Math.round((principal * rate) / (1 - (1 + rate) ** -months));
}

/** Monthly internal rate of return x 12, as a percentage rounded to one decimal place. */
export function yearlyCostPercent(received: number, instalment: number, months: number): number {
  if (received <= 0 || instalment * months < received) throw new Error("The loan must cost at least what was received");
  const presentValue = (rate: number) => {
    let value = 0;
    for (let month = 1; month <= months; month++) value += instalment / (1 + rate) ** month;
    return value;
  };
  let low = 0;
  let high = 1;
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (presentValue(middle) > received) low = middle;
    else high = middle;
  }
  return Math.round(low * 12 * 1000) / 10;
}

/** The fee for leaving early: a percentage of the fees for the months that remain. */
export const exitFee = (monthlyFee: number, termMonths: number, monthsUsed: number, percent: number): number =>
  percentOf(percent, (termMonths - monthsUsed) * monthlyFee);

/** Spec section 4: an amount within 2% of the truth counts as right. */
export const isCloseTo = (amount: number, truth: number): boolean => Math.abs(amount - truth) * 100 <= truth * 2;

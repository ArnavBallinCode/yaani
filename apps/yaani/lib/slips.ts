// Which of a person's own words don't match the terms, so the widget can strike them out. Code has already called the answer wrong.
import { readAmounts, type CheckLang, type MoreCheckLang } from "@yaani/core";
import { THOUSAND } from "./in-english-words";
import { isMoreCheck } from "./lines";
import { plainDigits } from "./summary-digits";
import type { Slip } from "./view";

interface Said extends Slip { readonly value: number }

/** The rupee sign belongs to the number after it. */
const RUPEE_SIGN = /(?:₹|\brs\.?)\s*$/i;
/** A plain "yes" or "no" that opens an answer. */
const OPENING = /^[^\p{L}]*(yes|yeah|yep|yup|no|nope|nah|haa?n?|ho|nahi|nahin|हाँ|हां|हा|हो|होय|नहीं|नही|नाही)(?![\p{L}\p{M}])/iu;

/** Code can't read number words in the newer languages, only digits and the word for a thousand after them. */
function digitsIn(said: string, lang: MoreCheckLang): Said[] {
  const thousand = new RegExp(`^\\s*(?:${THOUSAND[lang]})`, "u");
  return [...said.matchAll(/\p{Nd}[\p{Nd},]*(?:\.\p{Nd}+)?/gu)].map(({ 0: digits, index }) => {
    const value = Number(plainDigits(digits).replaceAll(",", ""));
    const more = thousand.exec(said.slice(index + digits.length))?.[0] ?? "";
    return { value: more ? value * 1_000 : value, start: index, end: index + digits.length + more.length };
  });
}

function amountsIn(said: string, lang: CheckLang): Said[] {
  if (isMoreCheck(lang)) return digitsIn(said, lang);
  return readAmounts(said, lang).filter(({ unreadable }) => !unreadable).map(({ value, start, end }) => ({ value, start, end }));
}

/**
 * Every place where `wrongAmount` was said. Without one the claim itself is wrong, such as "yes, it will cover it", so
 * all of it is marked. If that claim holds an amount, the amount may be right, so only an opening yes or no is marked.
 */
export function slipsIn(said: string, lang: CheckLang, wrongAmount: number | null): readonly Slip[] {
  const amounts = amountsIn(said, lang);
  if (wrongAmount !== null) {
    return amounts.filter(({ value }) => value === wrongAmount)
      .map(({ start, end }) => ({ start: start - (RUPEE_SIGN.exec(said.slice(0, start))?.[0].length ?? 0), end }));
  }
  if (amounts.length === 0) {
    const start = said.search(/\S/);
    return start < 0 ? [] : [{ start, end: said.trimEnd().length }];
  }
  const opening = OPENING.exec(said);
  return opening ? [{ start: opening[0].length - opening[1]!.length, end: opening[0].length }] : [];
}

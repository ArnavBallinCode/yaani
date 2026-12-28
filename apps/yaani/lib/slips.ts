// Which of a person's own words don't match the terms, so the widget can strike them out. Code has already called the answer wrong.
import { readAmounts, type CheckLang, type MoreCheckLang } from "@yaani/core";
import { THOUSAND } from "./in-english-words";
import { isMoreCheck } from "./lines";
import { plainDigits } from "./summary-digits";
import type { Slip } from "./view";

interface Said extends Slip { readonly value: number }

/** The rupee sign belongs to the number after it. */
const RUPEE_SIGN = /(?:₹|\brs\.?)\s*$/i;
const YES = "yes|yeah|yep|yup|haa?n?|ho|हाँ|हां|हा|हो|होय|হ্যাঁ|હા|ಹೌದು|അതെ|ହଁ|ਹਾਂ|ஆம்|ஆமாம்|ஆமா|అవును";
const NO = "no|nope|nah|nahi|nahin|नहीं|नही|नाही|না|ના|ಇಲ್ಲ|ഇല്ല|ନା|ନାହିଁ|ਨਹੀਂ|இல்லை|లేదు|కాదు";
/** A plain "yes" or "no" that opens an answer. */
const OPENING = new RegExp(`^[^\\p{L}]*(${YES}|${NO})(?![\\p{L}\\p{M}])`, "iu");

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
 * Every place where `wrongAmount` was said. Without one the claim is wrong: the "yes" in "yes, it will cover it", or all of
 * "it covers the whole fee". An amount inside such a claim may be right, so then nothing more is marked.
 */
export function slipsIn(said: string, lang: CheckLang, wrongAmount: number | null): readonly Slip[] {
  const amounts = amountsIn(said, lang);
  if (wrongAmount !== null) {
    return amounts.filter(({ value }) => value === wrongAmount)
      .map(({ start, end }) => ({ start: start - (RUPEE_SIGN.exec(said.slice(0, start))?.[0].length ?? 0), end }));
  }
  const opening = OPENING.exec(said);
  if (opening) return [{ start: opening[0].length - opening[1]!.length, end: opening[0].length }];
  const start = said.search(/\S/);
  return amounts.length > 0 || start < 0 ? [] : [{ start, end: said.trimEnd().length }];
}

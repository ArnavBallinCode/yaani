import { readAmounts, type AmountLang } from "../amounts";
import { hasLeftover, isNegated } from "./doubts";
import { readPhrases } from "./phrases";
import { parseAnswer, type AnswerText } from "./text";

/** One text's single amount, or null. An amount from the question counts only when it is the only one. */
function single(text: AnswerText, quotedAmounts: readonly number[]): number | null {
  if (text.numbers.some(({ unreadable }) => unreadable) || hasLeftover(text) || readPhrases(text).dontKnow) return null;
  const values = [...new Set(text.amounts.map(({ value }) => value))];
  const others = values.filter((value) => !quotedAmounts.includes(value));
  const [value, second] = others.length > 0 ? others : values;
  if (value === undefined || second !== undefined || isNegated(text, value, false, null)) return null;
  return value;
}

/** The amount guessed in the guess step. Null when there is none, several, or the two texts differ. Never graded. */
export function readGuess(
  original: string,
  lang: AmountLang,
  english?: string | null,
  quotedAmounts: readonly number[] = [],
): number | null {
  const guess = single(parseAnswer(original, readAmounts(original, lang)), quotedAmounts);
  if (english == null) return guess;
  return guess === single(parseAnswer(english, readAmounts(english, "en")), quotedAmounts) ? guess : null;
}

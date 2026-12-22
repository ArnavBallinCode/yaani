import type { AmountLang } from "../amounts";
import { readPhrases } from "./phrases";
import { MAX_ANSWER_LENGTH, parseAnswer, type AnswerText } from "./text";

/** One text's single amount, or null. An amount from the question counts only when it is the only one. */
function single(text: AnswerText, quotedAmounts: readonly number[]): number | null {
  if (text.unreadable || readPhrases(text).dontKnow) return null;
  const denied = new Set(
    text.clauses.flatMap((clause) => /(?:^| )(?:not (?:\S+ )?#(\d+)|#(\d+) नहीं)(?= |$)/.exec(clause.join(" "))?.slice(1) ?? []),
  );
  const values = [...new Set(text.amounts.filter((_, i) => !denied.has(String(i))).map(({ value }) => value))];
  const others = values.filter((value) => !quotedAmounts.includes(value));
  const [value, second] = others.length > 0 ? others : values;
  return value === undefined || second !== undefined ? null : value;
}

/** The amount guessed in the guess step. Null when there is none, several, or the two texts differ. Never graded. */
export function readGuess(
  original: string,
  lang: AmountLang,
  english?: string | null,
  quotedAmounts: readonly number[] = [],
): number | null {
  if (Math.max(original.length, english?.length ?? 0) > MAX_ANSWER_LENGTH) return null;
  const guess = single(parseAnswer(original, lang), quotedAmounts);
  if (english == null) return guess;
  return guess === single(parseAnswer(english, "en"), quotedAmounts) ? guess : null;
}

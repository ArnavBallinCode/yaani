import type { AmountLang } from "../amounts";
import { readPhrases } from "./phrases";
import { MAX_ANSWER_LENGTH, parseAnswer } from "./text";

/**
 * Whether the person asked something instead of answering. `repeat` only wants to hear it again.
 * Null when a rupee amount was said, because "is it 80,000?" is an answer, and for "I don't know".
 */
export function readAsking(original: string, lang: AmountLang, english?: string | null): "question" | "repeat" | null {
  if (Math.max(original.length, english?.length ?? 0) > MAX_ANSWER_LENGTH) return null;
  const texts = [parseAnswer(original, lang), ...(english == null ? [] : [parseAnswer(english, "en")])];
  const phrases = texts.map(readPhrases);
  if (texts.some(({ amounts, unreadable }) => unreadable || amounts.length > 0) || phrases.some(({ dontKnow, ack }) => dontKnow || ack)) return null;
  if (phrases.some(({ repeat }) => repeat)) return "repeat";
  return phrases.some(({ question }) => question) ? "question" : null;
}

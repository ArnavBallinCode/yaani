import { isHinglish, readAmounts, type Amount, type AmountLang } from "../amounts";
import { clean } from "./clean";
import { canonical, FILLER_PHRASES } from "./words";

export interface AnswerText {
  readonly raw: string;
  /** Rupee amounts, as "#0", "#1" in `clauses`. */
  readonly amounts: readonly Amount[];
  /** Counts of anything else, as "N0", "N1" in `clauses`. */
  readonly counts: readonly Amount[];
  readonly unreadable: boolean;
  /** The words as said, with "#" for each number, cut like `clauses`. For phrases like "I don't know". */
  readonly said: readonly (readonly string[])[];
  /** Canonical words between punctuation marks and words like "because" and "so". */
  readonly clauses: readonly (readonly string[])[];
}

const BREAKS = new Set(["|", "because", "so", "लेकिन", "यानी", "कि"]);
const PERCENT = /^(?:%|percent|percentage|per|cent|pct|प्रतिशत|फीसदी|परसेंट|पर्सेंट|pratishat)$/;
const SYMBOLS: Readonly<Record<string, string>> = { "+": "plus", "×": "x", "*": "x", "&": "and", "−": "minus", "=": "=", "-": "|" };

/** A small bare number is a count: "for two". A larger one, or any number beside a rupee sign, is an amount. */
const isRupees = ({ unit, value }: Amount): boolean => unit === "INR" || (unit === "none" && (value > 12 || value === 0));

export function parseAnswer(input: string, lang: AmountLang): AnswerText {
  const raw = input.replace(/\btwice\b/gi, "two times").replace(/\bthrice\b/gi, "three times");
  const numbers = readAmounts(raw, lang);
  const isHindi = lang === "hi" || isHinglish(raw);
  const amounts: Amount[] = [];
  const counts: Amount[] = [];
  const said: string[] = [];
  const tokens: string[] = [];

  const addWords = (text: string, before: Amount | undefined, after: Amount | undefined) => {
    let words = clean(text)
      .replace(/^\s*\/-/, " ")
      .replace(/\b(rs|re|inr)\s*\./g, "$1 ");
    // "78,000 - 76,400" and "-3,600" subtract. Any other dash is a pause.
    if (after && ((before && /^[^\p{L}]*[-–−]\s*(?:₹|rs)?\s*$/u.test(words)) || /(?:^|\s)[-−]₹?$/.test(words))) words = words.replace(/[-–−]/, " minus ");
    const found = words.match(/[\p{L}\p{M}\p{N}₹]+|[,.;:!?।\n"“”()…—–]+|[^\s]/gu) ?? [];
    found.forEach((word, i) => {
      if (i === 0 && before?.unit === "percent" && PERCENT.test(word)) return;
      if (i === 1 && before?.unit === "percent" && word === "cent") return;
      if (/^[,.;:!?।\n"“”()…—–]/.test(word)) {
        tokens.push("|");
        said.push("|");
        return;
      }
      said.push(word);
      const known = Object.hasOwn(SYMBOLS, word) ? SYMBOLS[word]! : canonical(word, isHindi);
      if (known !== null) tokens.push(known);
    });
  };

  let end = 0;
  numbers.forEach((number, i) => {
    addWords(raw.slice(end, number.start), numbers[i - 1], number);
    said.push("#");
    if (number.unit === "percent" && number.value === 50) tokens.push("half");
    else if (isRupees(number)) tokens.push(`#${amounts.push(number) - 1}`);
    else tokens.push(`N${counts.push(number) - 1}`);
    end = number.end;
  });
  addWords(raw.slice(end), numbers.at(-1), undefined);

  return {
    raw,
    amounts,
    counts,
    unreadable: numbers.some(({ unreadable }) => unreadable),
    said: cut(said, (word) => BREAKS.has(canonical(word, isHindi) ?? word)),
    clauses: cut(withoutFillerPhrases(tokens), (token) => BREAKS.has(token)),
  };
}

const withoutFillerPhrases = (tokens: readonly string[]): string[] =>
  FILLER_PHRASES.reduce((text, filler) => text.replaceAll(` ${filler} `, " "), ` ${tokens.join(" ")} `)
    .trim()
    .split(" ")
    .filter(Boolean);

function cut(tokens: readonly string[], isBreak: (token: string) => boolean): string[][] {
  const clauses: string[][] = [[]];
  for (const token of tokens) {
    if (isBreak(token)) clauses.push([]);
    else clauses.at(-1)!.push(token);
  }
  return clauses.filter((clause) => clause.length > 0);
}

const MARKERS = new Set(clean("no nope sorry wait actually rather correction oops नहीं नही सॉरी बल्कि nahi nahin balki").split(" "));
const BESIDE_MARKERS = new Set(clean("i mean rs re inr rupee rupees माफ कीजिए करना रुपये रुपए rupaye maaf").split(" "));

/**
 * "500, no, 1,000" in two parts: up to the first amount, and from the last one on. Null unless there are two amounts
 * with nothing but a correction between them.
 */
export function splitCorrection({ raw, amounts }: AnswerText): { readonly start: string; readonly end: string; readonly last: number } | null {
  const [first, last] = amounts;
  if (!first || !last || amounts.length !== 2) return null;
  const between = clean(raw.slice(first.end, last.start)).match(/[\p{L}\p{M}\p{N}₹]+/gu) ?? [];
  if (!between.some((word) => MARKERS.has(word)) || !between.every((word) => MARKERS.has(word) || BESIDE_MARKERS.has(word))) return null;
  return { start: raw.slice(0, first.end), end: raw.slice(last.start), last: last.value };
}

import { isHinglish, readAmounts, type Amount, type AmountLang } from "../amounts";
import { clean } from "./clean";
import { fromMarathi } from "./marathi";
import { canonical, FILLER_PHRASES, PERSON } from "./words";

/** Longer answers are not read. */
export const MAX_ANSWER_LENGTH = 1000;

export interface AnswerText {
  readonly raw: string;
  /** Rupee amounts, as "#0", "#1" in `clauses`. */
  readonly amounts: readonly Amount[];
  /** Counts of anything else, as "N0", "N1" in `clauses`. */
  readonly counts: readonly Amount[];
  /** Shares other than a half, as "P0", "P1" in `clauses`. */
  readonly percents: readonly Amount[];
  readonly unreadable: boolean;
  /** The words as said, with "#" for each number, cut like `clauses`. For phrases like "I don't know". */
  readonly said: readonly (readonly string[])[];
  /** The speaker takes an amount back. */
  readonly corrected: boolean;
  /** Canonical words between punctuation marks and words like "because" and "so". */
  readonly clauses: readonly (readonly string[])[];
}

const BREAKS = new Set(["|", "because", "so", "लेकिन", "यानी", "कि"]);
/** After a person's name these start a new thought, so the person is only being spoken to. */
const AFTER_ADDRESS = /^(?:#\d+|N\d+|i|we|it|loan|yes|no|नहीं|मुझे|मेरे|मैं|हम)$/;
const NEEDS_NOUN = /^(?:my|to|for|by|of|from|the|his|her|मेरे|का|and|और|pay|charge|cut|take|give|send|owe|get|receive|cost|add|need)$/;
const TAKE_BACK = "\\| (?:right )?(?:(?:oh|no|nope|नहीं|नही|nahi|nahin|sorry|सॉरी|wait|actually|rather) )+";
/** "500, no, 1,000" and "500, sorry, 1,000". */
const CORRECTION = new RegExp(`# [^#]*${TAKE_BACK}[^]*#`);
/** "दोनचे", for two, is one word, so the number would join the next one: "दोनचे हजार" is 1,000 for both, not 2,000. */
const FOR_THREE = /(?<![\p{L}\p{M}])तीनच[ेीा](?![\p{L}\p{M}])/gu;
const FOR_TWO = /(?<![\p{L}\p{M}])दोनच[ेीा](?![\p{L}\p{M}])/gu;
/** Speech-to-text writes "to" for "two": "500 each, so to make 1,000". Only where nothing else fits, so never "have to make". */
const HEARD_TWO = /(^\s*|[,.;:]\s*|\b(?:so|and|then|for|if|because|miss|missed|missing|these|those)\s+)too?(?=\s+(?:makes?|missed|payments|instal?lments|emis|dates)\b)/gi;
const BORROWER = /(?<![\p{L}\p{M}])(?:उधारकर्ता|कर्ज़दार|कर्जदार) को(?![\p{L}\p{M}])/gu;
const PERCENT = /^(?:%|percent|percentage|per|cent|pct|प्रतिशत|फीसदी|परसेंट|पर्सेंट|pratishat)$/;
const SYMBOLS: Readonly<Record<string, string>> = { "+": "plus", "×": "x", "*": "x", "&": "and", "−": "minus", "=": "=", "-": "|" };

/** "टाइम पे नहीं भर पाई": the payment was missed. */
const NOT_ON_TIME = /(?<![\p{L}\p{M}])(?:टाइम|समय|वक़्त|वक्त|time|samay)\s+(?:पे|पर|pe|par)\s+(?:नहीं|नही|nahi|nahin)\s+(?:(?:भर|दे|चुका|bhar|de|chuka)\s+(?:पाई|पाया|पाए|पाऊँ|पाऊं|पाऊँगी|पाऊँगा|पाऊंगी|पाऊंगा|pai|paya|paye|paaya)|भरीं?|भरा|भरे|दीं?|दिया|दिए|चुकाईं?|bhari|bhara|bhare|di|diya)(?![\p{L}\p{M}])/giu;
/** "दो किस्तें नहीं भरीं": two were missed. */
const NOT_PAID = /(?<=(?:किस्त|किस्तें|किश्त|किश्तें|ईएमआई|kist|kisht|kisten|emi|emis)\s+)(?:नहीं|नही|nahi|nahin)\s+(?:भरीं?|दीं?|चुकाईं?|bhari|di)(?![\p{L}\p{M}])/giu;
/** "500 है ना, तो…": a word that only asks the listener to agree, before the sentence goes on. */
const TAG_NA = /(?<=(?:(?<![\p{L}\p{M}])(?:है|हैं|hai|hain)|[\p{L}\p{M}](?:ेगा|ेगी|ेंगे|ता|ते|ती)))\s+(?:ना|न|na)(?=\s*[,।.]\s*\S)/giu;
/** In Marathi "ना" is never a "no". */
const TAG_NA_MARATHI = /(?<=[\p{L}\p{M}])\s+ना(?=\s*[,।.]\s*\S)/gu;

/** A small bare number is a count: "for two". A larger one, or any number beside a rupee sign, is an amount. */
const isRupees = ({ unit, value }: Amount): boolean => unit === "INR" || (unit === "none" && (value > 12 || value === 0));

export function parseAnswer(input: string, lang: AmountLang): AnswerText {
  const raw = (lang === "mr" ? input.replace(FOR_TWO, "दोन्हीचे").replace(FOR_THREE, "तिन्हीचे").replace(TAG_NA_MARATHI, "") : input)
    // "पाँच-पाँच सौ" and "पाँच सौ-पाँच सौ" are five hundred each.
    .replace(/(?<![\p{L}\p{M}\p{N}])((?:[\p{L}\p{M}]+|\p{N}+)(?: (?:सौ|शे|sau))?)-\1(?![\p{L}\p{M}\p{N}])/gu, "हर $1")
    .replace(HEARD_TWO, "$1two")
    .replace(NOT_ON_TIME, "miss")
    .replace(NOT_PAID, "miss")
    .replace(TAG_NA, "")
    // "हर एक पर 500": the "one" belongs to "each".
    .replace(/(?<![\p{L}\p{M}])(हर|har) (?:एक|ek)(?![\p{L}\p{M}])/giu, "$1")
    .replace(/!=/g, " ≠ ")
    .replace(/\b(?:twice|double)\b/gi, "two times").replace(/\bthrice\b/gi, "three times")
    .replace(/\bmultipl(?:ied|y) by\b/gi, "x")
    .replace(/^\s*ना(?=\s*(?:जी|भई|[,।.]))/u, "नहीं")
    // The contract calls the person "the borrower".
    .replace(BORROWER, "मुझे");
  const numbers = readAmounts(raw, lang);
  const isHindi = lang !== "en" || isHinglish(raw);
  const amounts: Amount[] = [];
  const counts: Amount[] = [];
  const percents: Amount[] = [];
  const said: string[] = [];
  const tokens: string[] = [];

  const addWords = (text: string, before: Amount | undefined, after: Amount | undefined) => {
    let words = clean(text)
      .replace(/^\s*\/-/, " ")
      .replace(/\b(rs|re|inr)\s*\./g, "$1 ");
    // A dash between amounts subtracts. A sign on a single amount must not disappear as a pause.
    if (after && before && /^[^\p{L}]*[-–−]\s*(?:₹|rs)?\s*$/u.test(words)) words = words.replace(/[-–−]/, " minus ");
    else if (after && /[-−][\s(]*(?:(?:₹|rs|re|rupees?|inr|रु|रुपये|रुपए)[\s.(]*)?$/.test(words)) words = words.replace(/[-−](?=[^-−]*$)/, " negative ");
    if (lang === "mr") words = fromMarathi(words);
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
    else if (number.unit === "percent") tokens.push(`P${percents.push(number) - 1}`);
    else tokens.push(`N${counts.push(number) - 1}`);
    end = number.end;
  });
  addWords(raw.slice(end), numbers.at(-1), undefined);

  return {
    raw,
    amounts,
    counts,
    percents,
    unreadable: numbers.some(({ unreadable }) => unreadable),
    said: cut(said, (word) => BREAKS.has(canonical(word, isHindi) ?? word)),
    corrected: CORRECTION.test(`${clean(said.join(" "))} `),
    // Speaking to someone is a pause: "no sir 3,600 more is needed".
    clauses: cut(withoutFillerPhrases(joined(tokens).map((token, i, all) => (isMeant(token, i, all) ? token : "|"))), (token) => BREAKS.has(token)),
  };
}

/** "3,600, plus 500, = 4,100" is one sum. */
function joined(tokens: readonly string[]): string[] {
  return tokens.filter((token, i) => token !== "|" || !/^(?:plus|=)$/.test(tokens[i + 1] ?? ""));
}

/** False for a person who is only spoken to: "sir, 1,000". */
function isMeant(token: string, i: number, tokens: readonly string[]): boolean {
  if (token !== PERSON || NEEDS_NOUN.test(tokens[i - 1] ?? "")) return true;
  const next = tokens[i + 1];
  return next !== undefined && !BREAKS.has(next) && !AFTER_ADDRESS.test(next);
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
  // "तो" alone is only a pause.
  return clauses.filter((clause) => clause.some((token) => token !== "तो"));
}

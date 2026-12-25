// The languages a summary is put into only when a person picks one. Sarvam translates, code checks the numbers, and
// Prism checks the meaning. A line that fails is not shown. Nothing here can pass a check.
import { readAmounts } from "@yaani/core";
import { spendOnSummaries } from "./limits";
import { SarvamError, type Sarvam } from "./sarvam";
import { ServiceError, type Deps } from "./service";
import { signed } from "./signature";
import { isText, line, MAX_POINTS, sameMeaning, spoken } from "./summary";
import { MORE_LANGS, type MoreLang, type SummaryLine } from "./summary-view";

/** Two translations, the title and the text, and one check. */
const CALLS_PER_LINE = 3;

const SCRIPTS: Record<MoreLang, RegExp> = {
  bn: /\p{Script=Bengali}/u, gu: /\p{Script=Gujarati}/u, kn: /\p{Script=Kannada}/u, ml: /\p{Script=Malayalam}/u,
  od: /\p{Script=Oriya}/u, pa: /\p{Script=Gurmukhi}/u, ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u,
  // Assamese shares its script with Bengali but never uses Bengali's letter for r. Maithili can't be told from Hindi this way.
  as: /^(?!.*\u09b0).*\p{Script=Bengali}/su, mai: /\p{Script=Devanagari}/u, ur: /\p{Script=Arabic}/u,
};

/** The first digit of each script, so that ৯ and 9 count as the same. */
const ZEROS = [0x0660, 0x06f0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66];
const plainDigits = (text: string) => text.replace(/\p{Nd}/gu, (digit) => {
  const code = digit.codePointAt(0)!;
  const zero = ZEROS.find((first) => code >= first && code < first + 10);
  return zero === undefined ? digit : String(code - zero);
});
const numbersIn = (text: string) => (plainDigits(text).replaceAll("٬", ",").replaceAll("٫", ".").match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((number) => Number(number.replaceAll(",", ""))).toSorted((a, b) => a - b);

/**
 * True if a translation has exactly the numbers of its English line. The amount reader does not know number words in these
 * languages, so an amount that is not written out in digits, such as "5 lakh", can't be checked and is turned down.
 */
export function digitsHold(said: string, english: string): boolean {
  const source = numbersIn(english);
  const found = numbersIn(said);
  if (source.length !== found.length || source.some((number, i) => number !== found[i])) return false;
  if (/₹/.test(said) && !/₹|\b(?:rs|inr|rupees?)\b/i.test(english)) return false;
  return readAmounts(english, "en").every(({ value, unit, unreadable }) => !(unit === "INR" || unit === "percent") || (!unreadable && value !== null && source.includes(value)));
}

async function translated(sarvam: Sarvam, english: SummaryLine, lang: MoreLang): Promise<SummaryLine | null> {
  const [title, text] = await Promise.all([sarvam.translate(english.title, lang), sarvam.translate(english.text, lang)]);
  if (!isText(title, 120) || !isText(text, 600) || !SCRIPTS[lang].test(title) || !SCRIPTS[lang].test(text)) return null;
  if (!digitsHold(spoken({ title, text }), spoken(english))) return null;
  return (await sameMeaning(sarvam, english.text, text)) ? line(lang, title, text) : null;
}

function readLines(given: unknown): SummaryLine[] {
  if (!Array.isArray(given) || given.length === 0 || given.length > MAX_POINTS) throw new ServiceError("bad_request", 400);
  return given.map((value: Partial<SummaryLine> | null) => {
    if (!isText(value?.title, 120) || !isText(value.text, 600) || typeof value.signature !== "string") throw new ServiceError("bad_request", 400);
    // Only our own English lines, so this can't be used to translate anything else.
    if (!signed("en", spoken({ title: value.title, text: value.text }), value.signature)) throw new ServiceError("not_allowed", 403);
    return { title: value.title, text: value.text, signature: value.signature };
  });
}

/** One entry for each English line, in the same order. Null where the translation did not pass its checks. */
export async function translateMore({ db, sarvam, now }: Deps, input: Record<string, unknown>): Promise<{ lines: (SummaryLine | null)[] }> {
  const lang = MORE_LANGS.find((code) => code === input.lang);
  if (!lang) throw new ServiceError("bad_request", 400);
  const english = readLines(input.lines);
  if (!(await spendOnSummaries(db, english.length * CALLS_PER_LINE, now()))) throw new ServiceError("summary_paused", 503);
  try {
    return { lines: await Promise.all(english.map((next) => translated(sarvam, next, lang))) };
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    console.error(error.message);
    throw new ServiceError("summary_unavailable", 503);
  }
}

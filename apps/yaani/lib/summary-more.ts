// The languages a summary is put into only when a person picks one. Sarvam translates, code checks the numbers, and
// Prism checks the meaning. A line that fails is not shown. Nothing here can pass a check.
import { readAmounts } from "@yaani/core";
import { spendOnSummaries } from "./limits";
import { SarvamError, translatorsFor, type Sarvam, type Translator } from "./sarvam";
import { ServiceError, type Deps } from "./service";
import { signed } from "./signature";
import { isText, line, MAX_POINTS, sameMeaning, spoken } from "./summary";
import { MORE_LANGS, SCRIPTS, type MoreLang, type SummaryLine } from "./summary-view";

/** Two translations, the title and the text, and one check. */
const CALLS_PER_LINE = 3;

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

async function translated(sarvam: Sarvam, english: SummaryLine, lang: MoreLang, model: Translator): Promise<SummaryLine | null> {
  const [title, text] = await Promise.all([sarvam.translate(english.title, lang, model), sarvam.translate(english.text, lang, model)]);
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

/** The model names let a caller tell which translations passed each check. Both
 * arrays keep the input order, with null where no verified version is available. */
interface Translations {
  lines: (SummaryLine | null)[];
  models: (Translator | null)[];
}

export async function translateMore({ db, sarvam, now }: Deps, input: Record<string, unknown>): Promise<Translations> {
  const lang = MORE_LANGS.find((code) => code === input.lang);
  if (!lang) throw new ServiceError("bad_request", 400);
  const english = readLines(input.lines);
  if (!(await spendOnSummaries(db, english.length * CALLS_PER_LINE, now()))) throw new ServiceError("summary_paused", 503);
  try {
    const plan = english.map(next => translatorsFor(lang, spoken(next)));
    const lines = await Promise.all(english.map((next, i) => translated(sarvam, next, lang, plan[i]!.first)));
    const models = lines.map((line, i) => line ? plan[i]!.first : null);
    // Only a rejected translation gets a second rendering. Keep the same signed
    // English input, slot, number checks and meaning threshold on both attempts.
    const missing = plan.flatMap(({ second }, i) => !lines[i] && second ? [{ i, model: second }] : []);
    if (missing.length && await spendOnSummaries(db, missing.length * CALLS_PER_LINE, now())) {
      const retries = await Promise.allSettled(missing.map(({ i, model }) => translated(sarvam, english[i]!, lang, model)));
      let unavailable: SarvamError | undefined;
      for (const [index, retry] of retries.entries()) {
        const { i, model } = missing[index]!;
        if (retry.status === "rejected") {
          if (!(retry.reason instanceof SarvamError)) throw retry.reason;
          unavailable = retry.reason;
        } else if (retry.value) {
          lines[i] = retry.value;
          models[i] = model;
        }
      }
      // The panel marks partial results as incomplete and offers every original.
      // A complete outage must still show the service error and retry control.
      if (unavailable && !lines.some(Boolean)) throw unavailable;
    }
    return { lines, models };
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    console.error(error.message);
    throw new ServiceError("summary_unavailable", 503);
  }
}

// Our strict code grades English, Hindi and Marathi. An answer in one of the newer languages is put into English first.
// Sarvam 105B only rewords it. Code then checks that every number and every "not" is still there, and Prism that it means the same.
// If any of them doubts the reading, it is thrown away and the person is asked for just the amount, which code reads by itself.
import { readAmounts, type MoreCheckLang } from "@yaani/core";
import { readAsking } from "@yaani/core/server";
import { countNo, LANGUAGE, MONEY_WORDS, PLAIN, ROUND, RUPEES, THOUSAND } from "./in-english-words";
import type { Sarvam } from "./sarvam";
import { plainDigits, sameDigits } from "./summary-digits";
import { SCRIPTS } from "./summary-view";

/** Below this, Prism is not sure enough that the English says what the person said. */
const FAITHFUL = 0.8;
const IS_FAITHFUL = "Is the translation a faithful reading of the original: the same amounts, and the same claim about whether money is short, cut, paid, saved or received?";
const MAX_ENGLISH = 600;
/** English words that people mix into any language. Another one could be the person's own language in English letters. */
const MIXED_IN = /^(?:rs|inr|rupees?|loan|fees?|charges?|penalty|fine|emi|processing|course|bank|account|total|extra|only|less|more|short|yes|no|not|ok|okay|x)$/i;

/** "A thousand" as 1000 and "five hundred" as 500, only between words that we know. So "two thousand", "a thousand five hundred" and "about a thousand" stay as they are. */
function roundInFigures(text: string, lang: MoreCheckLang): string {
  const { one, thousand, fiveHundred, before } = ROUND[lang];
  const { no, me, short, extra, charge, pay, only, come } = PLAIN[lang];
  const letter = "[\\p{L}\\p{M}\\p{N}]";
  const start = `(?<=^[^\\p{L}\\p{N}]*|(?<!${letter})(?:${[before, no, me, extra, charge, only].join("|")})[,.:।]?\\s+)`;
  const end = `(?=\\s*(?:${RUPEES[lang]}|(?:${[short, extra, charge, pay, only, come].join("|")})(?!${letter})|$|[^\\p{L}\\p{M}\\p{N}\\s]))`;
  return text.replace(new RegExp(`${start}(?:(?:${one})\\s+)?(?:${thousand})${end}`, "gu"), "1000").replace(new RegExp(`${start}(?:${fiveHundred})${end}`, "gu"), "500");
}

/**
 * The same words with every number in the digits 0 to 9, "75 হাজার" as 75000 and "3 হাজার 600" as 3600.
 * When more of the amount follows in words, such as "3 হাজার ছয়শো", the 3 is taken out: it must not be read as ₹3 or as ₹3,000.
 */
export function inFigures(said: string, lang: MoreCheckLang): string {
  const both = new RegExp(`(?<![\\d.,])(\\d{1,3})\\s*(?:${THOUSAND[lang]})\\s*(\\d{3})(?![\\d,.]*\\d)`, "gu");
  const count = "(\\d[\\d,]*(?:\\.\\d+)?)\\s*";
  const whole = new RegExp(`${count}(?:${THOUSAND[lang]})(?=\\s*(?:${RUPEES[lang]}|$|[^\\p{L}\\p{M}\\p{N}\\s]))`, "gu");
  const started = new RegExp(`${count}(?=${THOUSAND[lang]})`, "gu");
  return roundInFigures(plainDigits(said).normalize("NFC").trim(), lang)
    .replace(both, (_, thousands: string, rest: string) => String(Number(thousands) * 1000 + Number(rest)))
    .replace(whole, (_, digits: string) => String(Math.round(Number(digits.replaceAll(",", "")) * 1000))).replace(started, "");
}

/** An amount in any of the ways people write one. */
const amountIn = (lang: MoreCheckLang) => `(?:₹|rs\\.?|rupees)?\\s*(?<amount>\\d[\\d,]*(?:\\.\\d+)?)\\s*(?:/-|₹|rs\\.?|rupees?|${RUPEES[lang]})?`;
const END = "[\\s.!।]*$";

/** One of the plainest answers, such as "3,600 টাকা কম পড়বে", word for word in English. Null if anything else is said, even one more word such as a "not". */
function plainAnswer(text: string, lang: MoreCheckLang): string | null {
  const { no, me, short, extra, charge, pay, only, come } = PLAIN[lang];
  const amount = amountIn(lang);
  const read = (words: string) => new RegExp(`^(?:(?<no>${no})[\\s,.।]+)?(?:(?:${me})\\s+)?${words}${END}`, "iu").exec(text)?.groups;
  const say = (saysNo: string | undefined, english: string) => (saysNo ? `No, ${english}.` : `${english[0]!.toUpperCase()}${english.slice(1)}.`);

  const less = read(`${amount}\\s+(?:${short})`);
  if (less) return say(less.no, `it will be short by ${less.amount} rupees`);
  const comes = read(`(?:(?<before>${only})\\s+)?${amount}(?:\\s+(?<after>${only}))?\\s+(?:${come})`);
  if (comes) return say(comes.no, `${comes.before || comes.after ? "only " : ""}${comes.amount} rupees will come`);
  const cost = read(`${amount}(?:\\s+(?<extra>${extra}))?(?:\\s+(?<charge>${charge}))?(?:\\s+(?<pay>${pay}))?`);
  if (cost) return say(cost.no, `${cost.amount} rupees${cost.extra ? " extra" : ""}${cost.charge ? " charge" : ""}${cost.pay ? " must be paid" : ""}`);
  return null;
}

/** What code can read without help: an amount alone, one of the plainest answers, or an answer in English letters, which is graded as English. Null for the rest. */
export function readAlone(said: string, lang: MoreCheckLang): string | null {
  const text = inFigures(said, lang);
  const alone = new RegExp(`^${amountIn(lang)}${END}`, "iu").exec(text)?.groups?.amount;
  if (alone) return `${alone} rupees`;
  return plainAnswer(text, lang) ?? (SCRIPTS[lang].test(text) ? null : text);
}

/** The sentences to follow carry the person's own amount, so the model has no other one to copy. With two amounts it could copy the wrong one, so they carry an N. */
function promptFor(lang: MoreCheckLang, said: readonly string[]): string {
  const words = MONEY_WORDS[lang];
  const amount = said.length > 1 ? "N" : said[0];
  const by = amount ? ` by ${amount} rupees` : "";
  const withAmount = amount ? `
- another amount is needed: "${amount} rupees more is needed."
- ${words.cut}: "${amount} rupees will be cut." Cut for a fee: "${amount} rupees will be cut as the fee."
- money that reaches them: "${amount} rupees will come.", "Only ${amount} rupees will come." or "The full ${amount} rupees will come." With an account: "${amount} rupees will come into the account."
- ${words.left}: "${amount} rupees will be left over."
- ${words.pay}: "${amount} rupees must be paid." On top of the usual payment: "${amount} rupees extra must be paid."
- ${words.discount}: "${amount} rupees discount."
- for one, two or three instalments: "${amount} rupees for each instalment", "${amount} rupees for two instalments", "${amount} rupees for three instalments"` : "";
  return `You put what a person said in ${LANGUAGE[lang]} about a loan into short, natural English, with normal English word order.
Say exactly what they said, even if it is wrong or strange. Never correct it, complete it, explain it or answer it. Leave nothing out and add nothing.
Keep every number they said, in digits, and no other number. Keep every yes, no and not.
How to say these in English${amount === "N" ? ". N stands for the amount they said in that part, so write that amount and never the letter N" : ""}:
- ${words.short}: "It will be short${by}." With a "not": "It will not be short${by}."
- ${words.enough}: "It will be enough."
- ${words.notEnough}: "It will not be enough."
- the whole fee can or cannot be paid: "The full fee can be paid." or "The full fee cannot be paid."${withAmount}
- "Yes, I understood." only for understanding. "I don't know." for not knowing. "Please say that again." for wanting it repeated.
Reply with one JSON object and nothing else: {"english":"..."}`;
}

const plain = (digits: string) => digits.replaceAll(",", "");

/** What is worth one more try: with two or more amounts the model sometimes writes the N itself, or leaves one of them out. Never a "not", because a hint about that could turn the meaning round. */
function problemIn(english: string, amounts: readonly string[]): string | null {
  if (/\bN\b/.test(english)) return "The draft has the letter N where it needs an amount.";
  const kept = (english.match(/\d[\d,]*/g) ?? []).map(plain);
  const missing = amounts.filter((amount) => !kept.includes(plain(amount)));
  return missing.length > 0 ? `The draft leaves out ${missing.join(" and ")}. Say it where the person said it.` : null;
}

/** A larger number is an amount even without "rupees". "Two instalments" is only a count. */
const LARGEST_COUNT = 12;

/** Only code may read an amount. One that isn't in the person's own digits, such as "three thousand six hundred", was read by the model. */
function hasAmountInWords(english: string): boolean {
  const inDigits = (english.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((digits) => Number(plain(digits)));
  return readAmounts(english, "en").some(({ value, unit, unreadable }) =>
    (unreadable || unit === "INR" || unit === "percent" || value > LARGEST_COUNT) && !inDigits.includes(value));
}

/** The answer in English, or null if it can't be trusted. Throws only when Sarvam itself fails. */
export async function inEnglish(sarvam: Pick<Sarvam, "chat" | "score">, said: string, lang: MoreCheckLang): Promise<string | null> {
  const text = inFigures(said, lang);
  if ((text.match(/[a-z]+/gi) ?? []).some((word) => !MIXED_IN.test(word))) return null;
  // A thousand that is still there belongs to an amount that code couldn't read.
  if (new RegExp(THOUSAND[lang], "u").test(text)) return null;
  const amounts = [...new Set((text.match(/\d[\d,]*/g) ?? []).map((digits) => digits.replace(/,$/, "")))];
  const ask = async (draft?: string, problem?: string) => (await sarvam.chat(promptFor(lang, amounts), JSON.stringify({
    language: LANGUAGE[lang], said: text, ...(amounts.length > 1 && { amounts }), ...(draft && { draft, problem }),
  }), undefined, "english")).english;
  let answer = await ask();
  const problem = typeof answer === "string" ? problemIn(answer, amounts) : null;
  if (problem) answer = await ask(answer as string, problem);
  if (typeof answer !== "string" || !answer.trim() || answer.length > MAX_ENGLISH) return null;
  const english = answer.replace(/\btakas?\b/gi, "rupees");
  if (!sameDigits(text, english) || hasAmountInWords(english) || countNo(text, lang) !== countNo(english, "en")) return null;
  // Hearing a question again can't pass anyone or count against them, so it doesn't need a second opinion.
  if (readAsking(english, "en") === "repeat") return english;
  const { faithful = 0 } = await sarvam.score({ original: text, translation: english }, { faithful: IS_FAITHFUL });
  return faithful >= FAITHFUL ? english : null;
}

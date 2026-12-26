// The practice call with a made-up loan agent. Code, not a model, decides which questions a person asked.
import { practiceCallText } from "./practice-call-text";
import type { SummaryLang } from "./summary-view";

/** What someone should ask before they agree to a loan. */
export const ASKS = ["fee", "received", "total"] as const;
export type Ask = (typeof ASKS)[number];

/** The lines of the sample agreement that answer each question. */
export const SAMPLE_LINES: Readonly<Record<Ask, string>> = {
  fee: "A processing fee of Rs. 3,600, which is not refundable, will be deducted from the sanctioned amount before payment.",
  received: "The borrower will receive Rs. 76,400 in their bank account.",
  total: "The loan is repayable in 18 equated monthly instalments of Rs. 5,258 each, a total of Rs. 94,644.",
};

/** The page hangs up a little before a minute, because Sarvam bills each minute that has started. */
export const CALL_SECONDS = 55;

const LATE_FEE = /\b(?:late|missed|overdue)(?: payment)? (?:fees?|charges?)\b/g;
const FEE = /\b(?:fees?|charges?|deduct\w*|deductions?|hidden costs?|katega|kategi|katoge)\b|(?:^|[^\u0900-\u097F])फी(?:स|ज)?(?![\u0900-\u097F])|शुल्क|चार्ज|कटेग|कटौती|काटें?ग|काटोग|कापणार|कापून|कपात/;
export const HOW_MUCH = /\b(?:how much|what amount|what do i get|what will i get|kitn[aei]|kiti)\b|कितन|किती/;
const ARRIVES = /\b(?:receive|reach(?:es)?|get|credited|in hand|bank|account|milega|milenge|milegi|aayega|aayenge|haath|khate)\b|मिले|मिळ|खाते|खात्या|आएग|आएँग|आएंग|येती|येई|हाथ|हातात/;
const ALTOGETHER = /\b(?:total|altogether|in all|overall|kul|ekun)\b|कुल|एकूण/;
const REPAID = /\b(?:pay|repay|repayment|paying|pay back|give back|cost|chukana|bharna|dena|lautana)\b|चुका|भरना|भरने|देना|देने|लौटा|फेड|भराय|भराव|द्याय|द्याव/;

/** Speech to text writes the same word with or without the dot below, so it is dropped before matching. */
export const plain = (line: string) => line.normalize("NFD").replace(/\u093C/g, "").normalize("NFC").toLowerCase();

export function asksIn(line: string): Ask[] {
  const text = plain(line);
  const isTotal = ALTOGETHER.test(text) && REPAID.test(text) || /\bhow much\b.*\b(?:repay|pay back)\b/.test(text);
  return [
    ...(FEE.test(text.replace(LATE_FEE, "")) ? ["fee" as const] : []),
    ...(!isTotal && HOW_MUCH.test(text) && ARRIVES.test(text) || /\bin hand\b/.test(text) ? ["received" as const] : []),
    ...(isTotal ? ["total" as const] : []),
  ];
}

/** The first line in which the person asked each question, in their own words, or null when none was heard. */
export function heard(lines: readonly string[]): Readonly<Record<Ask, string | null>> {
  const first = (ask: Ask) => lines.find((line) => asksIn(line).includes(ask)) ?? null;
  return { fee: first("fee"), received: first("received"), total: first("total") };
}

/** The typed lender. It pushes, and gives a figure only when it is asked for one. */
export function lenderReply(lang: SummaryLang, line: string, turn: number, answers: Readonly<Record<Ask, string>> = practiceCallText[lang].answers): string {
  const t = practiceCallText[lang];
  const asked = asksIn(line);
  return asked.length > 0 ? [...new Set(asked.map((ask) => answers[ask]))].join(" ") : t.pushes[turn % t.pushes.length]!;
}

// Turns clauses picked from a business's own terms into an explanation and a graded question in every language.
// Server only: what it returns holds the answers.
//
// Nothing here is written by a model. A clause names a kind and points at figures in the text. Code reads those figures
// from the text again, works out each answer, and fills in sentences that people wrote.
import { readAmounts } from "./amounts";
import { draft, formatNumber as n, locateQuote, percentOf, rupees as rs } from "./fixtures/calc";
import type { AmountQuestion, CheckStep, CheckVersion, Fact, Localized, Pointer, PublicDoc, PublicStep, Quote, Script, ServerFixture, Step, Topic } from "./types";

export const CLAUSE_KINDS = ["each_time", "repeats", "leave_early", "cut_first", "percent"] as const;
export type ClauseKind = (typeof CLAUSE_KINDS)[number];
export const CLAUSE_EVENTS = ["missed_payment", "bounced_payment", "missed_booking", "late_day", "other"] as const;
export type ClauseEvent = (typeof CLAUSE_EVENTS)[number];
export type Period = "month" | "year";
export type FigureUnit = "rupees" | "percent" | "months";

/** A figure in the terms: its sentence, and the amount as code reads it there. */
export interface Figure {
  readonly line: string;
  readonly value: number;
}

export interface Clause {
  readonly kind: ClauseKind;
  readonly figures: Readonly<Record<string, Figure>>;
  /** For `each_time`. */
  readonly event?: ClauseEvent;
  /** For `repeats`. */
  readonly period?: Period;
}

export interface Slot {
  readonly name: string;
  readonly unit: FigureUnit;
  readonly optional?: true;
}

/** The figures each kind needs. */
export const CLAUSE_SLOTS: Readonly<Record<ClauseKind, readonly Slot[]>> = {
  each_time: [{ name: "charge", unit: "rupees" }],
  repeats: [{ name: "price", unit: "rupees" }, { name: "start", unit: "rupees", optional: true }],
  leave_early: [{ name: "share", unit: "percent" }, { name: "price", unit: "rupees" }, { name: "term", unit: "months" }],
  cut_first: [{ name: "total", unit: "rupees" }, { name: "fee", unit: "rupees" }],
  percent: [{ name: "share", unit: "percent" }],
};

export const MAX_CLAUSES = 5;

/** The clause cannot become a fair question. The message is for the business. */
export class ClauseError extends Error {}

// ---- Reading the terms ----

/** One spelling of the text: no doubled spaces, and sentences that a PDF broke over several lines are whole again. */
export function tidyTerms(text: string): string {
  return text
    .normalize("NFC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200b-\u200d\u2060\ufeff\u00ad]/g, (c) => (c === "\u200c" || c === "\u200d" ? c : ""))
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    // "set-" and "up fee" on two lines are one word.
    .replace(/(\p{L}-)\n(?=\p{Ll})/gu, "$1")
    // A line that stops mid-sentence and goes on in lower case, or with a figure, was only wrapped.
    .replace(/([^\n.;:!?।])\n(?=[a-z₹(]|\d[\d,]*(?:\.\d+)?(?:%| [a-z])|Rs\b|INR\b)/g, "$1 ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

const NOT_AN_END = /(?:^|[\s(])(?:rs|re|no|nos|inr|e\.g|i\.e|viz|ltd|pvt|co|mr|mrs|ms|dr|sec|art|cl|vs|approx|max|min)\.$|^\(?(?:\d+|[a-z]|[ivx]+)(?:\.\d+)*[.)]$/i;

/** The sentences of the terms, each exactly as written. */
export function linesOf(terms: string): string[] {
  return terms.split("\n").flatMap((paragraph) => {
    const lines: string[] = [];
    let start = 0;
    for (const { index } of paragraph.matchAll(/(?<=[.;?!।][)"”]?) (?=\S)/g)) {
      if (NOT_AN_END.test(paragraph.slice(start, index))) continue;
      lines.push(paragraph.slice(start, index));
      start = index + 1;
    }
    return [...lines, paragraph.slice(start)].filter((line) => line.length > 0);
  });
}

export interface FoundFigure extends Figure {
  readonly unit: FigureUnit;
  /** The figure with its rupee sign or unit, as written. */
  readonly text: string;
}

/** Every rupee amount, percentage and length of time that a question may use. */
export function figuresIn(line: string): FoundFigure[] {
  return readAmounts(line, /[\u0900-\u097f]/.test(line) ? "hi" : "en").flatMap(({ value, unit, start, end, unreadable }) => {
    if (unreadable || value <= 0) return [];
    // "twelve (12) months": the number and its unit stand apart.
    const after = /^\)? ?(?:(%|per ?cent\b)|(months?\b|महीन)|(years?\b|साल))/i.exec(line.slice(end));
    const kind = unit === "INR" ? "rupees" : unit === "percent" || after?.[1] ? "percent" : unit === "months" || after?.[2] ? "months" : unit === "years" || after?.[3] ? "years" : null;
    if (kind === null) return [];
    const before = kind === "rupees" ? /(?:₹|Rs\.?|INR|Rupees|रु\.?) ?$/i.exec(line.slice(0, start))?.[0].length ?? 0 : 0;
    const opens = after?.[0].startsWith(")") && line[start - 1] === "(" ? 1 : 0;
    const text = line.slice(start - before - opens, end + (kind === "rupees" ? 0 : (after?.[0].length ?? 0)));
    return [{ line, text, value: kind === "years" ? value * 12 : value, unit: kind === "years" ? "months" : kind }];
  });
}

/** Words that can change a figure's meaning in ways a question would not show. The business is asked to look again. */
const LIMITS = /\b(?:up to|upto|maximum|minimum of (?:rs|₹|inr)|at least (?:rs|₹|inr)|capped|whichever|subject to|not exceeding|plus (?:gst|tax|applicable)|exclusive of|excluding|\+ ?gst|may vary|from time to time)\b/i;

/** Said anywhere in the terms, it adds to every price in them. */
const TAX_ON_TOP = /\b(?:exclud\w+|exclusive|plus|additional|\+|extra)\b[^.\n]{0,40}\b(?:gst|tax(?:es)?)\b|\b(?:gst|tax(?:es)?)\b[^.\n]{0,30}\b(?:extra|additional|on top)\b/i;
const DAILY = /\b(?:per|each|every|a|for each|for every) (?:\w+ )?day\b|\bdaily\b|प्रति ?दिन|हर दिन|रोज|दररोज|प्रति ?दिवस/i;
const MONTHLY = /\bmonth(?:s|ly)?\b|\bp\.?m\.?\b|महीन|माह|मासिक|महिन/i;
const YEARLY = /\b(?:years?|yearly|annual|annually|annum)\b|साल|वर्ष|वार्षिक/i;
const EVERY_TIME = /\b(?:each|every|per|any|instances?|occasions?)\b|हर|प्रत्येक|प्रति/i;

const NOT_A_CHARGE = /\b(?:gst|tax(?:es)?|vat|discount|cash ?back|off|per annum|p\.?a\.?|per year|yearly|annual(?:ly)?|per month|monthly)\b|सालाना|वार्षिक|छूट|सवलत/i;
const TAKEN_OFF = /\b(?:deduct\w*|cut|withh[eo]ld|net of|less|adjusted|retained|before (?:payment|disburs\w+|payout|transfer))\b|काट|कट|काप|वजा/i;
const STILL_LEFT = /\b(?:remaining|remainder|balance|unexpired|left|rest of)\b|बाकी|बचे|शेष|उरले|उर्वरित/i;

/** What the clause claims and its own sentence does not say. A right figure with the wrong meaning is still a wrong question. */
export function mismatchIn({ kind, event, period = "month", figures }: Clause): string | null {
  const says = (name: string, pattern: RegExp) => pattern.test(figures[name]?.line ?? "");
  if (kind === "each_time" && (event === "late_day") !== says("charge", DAILY)) {
    return event === "late_day" ? "This sentence doesn't say the charge is for every day. Change when it applies." : "This sentence seems to charge for every day. Change when it applies.";
  }
  if (kind === "repeats" && !says("price", period === "month" ? MONTHLY : YEARLY)) return `This sentence doesn't say the price is for every ${period}. Check that it is.`;
  if (kind === "leave_early" && !says("price", MONTHLY)) return "This sentence doesn't say the fee is for every month. Check that it is.";
  if (kind === "leave_early" && !says("share", STILL_LEFT)) return "This sentence doesn't say the share is of the fees for the remaining months. Check that it is.";
  if (kind === "cut_first" && !says("fee", TAKEN_OFF)) return "This sentence doesn't say the fee is taken off before the money arrives. Check that it is.";
  if (kind === "percent" && says("share", NOT_A_CHARGE)) return "This percentage looks like tax, a discount or interest over time, not a charge on one amount. Check that the question fits.";
  return null;
}

// ---- The questions ----

interface Values {
  readonly [name: string]: number;
}

interface Asked {
  readonly truth: number;
  /** Amounts the question itself says. */
  readonly quoted?: readonly number[];
  /** Other amounts a person may have in mind. None may be taken for the right one. */
  readonly near: readonly number[];
}

interface Made {
  readonly label: Script;
  readonly explain: Script;
  readonly first: Script;
  readonly retry: Script;
  /** The rule and the first answer, never the retry's. */
  readonly reexplain: Script;
  readonly answer: Script;
  readonly asked: { readonly first: Asked; readonly retry: Asked };
  /** What the answers are about, so that the same rules read them as for the two samples. */
  readonly topics: { readonly first: Topic; readonly retry: Topic };
}

const EVENTS: Readonly<Record<ClauseEvent, { each: readonly [string, string, string]; twice: readonly [string, string, string]; thrice: readonly [string, string, string] }>> = {
  missed_payment: {
    each: ["each time you miss a payment date", "हर बार भुगतान की तारीख़ चूकने पर", "प्रत्येक वेळी पैसे भरायची तारीख चुकली, तर"],
    twice: ["you miss two payment dates", "आप दो बार भुगतान की तारीख़ चूक गए", "तुमच्याकडून दोन वेळा पैसे भरायची तारीख चुकली"],
    thrice: ["you miss three payment dates", "आप तीन बार भुगतान की तारीख़ चूक गए", "तुमच्याकडून तीन वेळा पैसे भरायची तारीख चुकली"],
  },
  bounced_payment: {
    each: ["each time a payment bounces", "हर बार भुगतान बाउंस होने पर", "प्रत्येक वेळी पेमेंट बाउंस झालं, तर"],
    twice: ["two of your payments bounce", "आपके दो भुगतान बाउंस हो गए", "तुमची दोन पेमेंट बाउंस झाली"],
    thrice: ["three of your payments bounce", "आपके तीन भुगतान बाउंस हो गए", "तुमची तीन पेमेंट बाउंस झाली"],
  },
  missed_booking: {
    each: ["each time you miss a booking", "हर बार बुकिंग पर न पहुँचने पर", "प्रत्येक वेळी बुकिंगला आला नाहीत, तर"],
    twice: ["you miss two bookings", "आप दो बार बुकिंग पर नहीं पहुँचे", "तुम्ही दोन वेळा बुकिंगला आला नाहीत"],
    thrice: ["you miss three bookings", "आप तीन बार बुकिंग पर नहीं पहुँचे", "तुम्ही तीन वेळा बुकिंगला आला नाहीत"],
  },
  late_day: {
    each: ["for each day you are late", "हर एक दिन की देरी पर", "प्रत्येक दिवसाच्या उशिरासाठी"],
    twice: ["you are two days late", "आपको दो दिन की देरी हो गई", "तुम्हाला दोन दिवस उशीर झाला"],
    thrice: ["you are three days late", "आपको तीन दिन की देरी हो गई", "तुम्हाला तीन दिवस उशीर झाला"],
  },
  other: {
    each: ["each time this charge applies", "हर बार ये चार्ज लागू होने पर", "प्रत्येक वेळी हा चार्ज लागू झाला, तर"],
    twice: ["this charge applies two times", "ये चार्ज दो बार लागू हुआ", "हा चार्ज दोन वेळा लागू झाला"],
    thrice: ["this charge applies three times", "ये चार्ज तीन बार लागू हुआ", "हा चार्ज तीन वेळा लागू झाला"],
  },
};

const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? "" : "s"}`;

function eachTime({ charge }: Values, { event = "other" }: Clause): Made {
  const { each, twice, thrice } = EVENTS[event];
  const [two, three] = [charge! * 2, charge! * 3];
  const missing = (missed: number): Topic => ({ kind: "late_charge", charge: charge!, missed, instalment: null });
  return {
    topics: { first: missing(2), retry: missing(3) },
    label: draft("Charge each time", "हर बार का चार्ज", "प्रत्येक वेळचा चार्ज"),
    explain: draft(`${rs(charge!)} is charged ${each[0]}.`, `${each[1]} ${n(charge!)} रुपये लगेंगे।`, `${each[2]} ${n(charge!)} रुपये लागतील.`),
    first: draft(`Suppose ${twice[0]}. How much will you be charged in total for that?`, `मान लीजिए ${twice[1]}। इसके लिए कुल कितने रुपये चार्ज लगेगा?`, `समजा ${twice[2]}. यासाठी एकूण किती रुपये चार्ज लागेल?`),
    retry: draft(`Now suppose ${thrice[0]}. How much will you be charged in total for that?`, `अब मान लीजिए ${thrice[1]}। इसके लिए कुल कितने रुपये चार्ज लगेगा?`, `आता समजा ${thrice[2]}. यासाठी एकूण किती रुपये चार्ज लागेल?`),
    reexplain: draft(
      `It's ${rs(charge!)} every time, not just once. Two times ${rs(charge!)} is ${rs(two)}.`,
      `हर बार ${n(charge!)} रुपये लगते हैं, सिर्फ़ एक बार नहीं। दो बार के ${n(two)} रुपये हुए।`,
      `प्रत्येक वेळी ${n(charge!)} रुपये लागतात, फक्त एकदाच नाही. दोन वेळचे ${n(two)} रुपये झाले.`,
    ),
    answer: draft(`Three times ${rs(charge!)} is ${rs(three)}.`, `तीन बार, हर बार ${n(charge!)} रुपये। कुल ${n(three)} रुपये।`, `तीन वेळा, प्रत्येक वेळी ${n(charge!)} रुपये. एकूण ${n(three)} रुपये.`),
    asked: { first: { truth: two, near: [charge!, three] }, retry: { truth: three, near: [charge!, two] } },
  };
}

function repeats({ price, start = 0 }: Values, { period = "month" }: Clause): Made {
  const [a, b] = period === "month" ? [3, 5] : [2, 3];
  const fees = { a: a * price!, b: b * price! };
  const total = { a: fees.a + start, b: fees.b + start };
  const hi = period === "month" ? { every: "हर महीने", unit: "महीने" } : { every: "हर साल", unit: "साल" };
  const mr = period === "month" ? { every: "दर महिन्याला", unit: "महिने", of: "महिन्यांचे" } : { every: "दर वर्षी", unit: "वर्षं", of: "वर्षांचे" };
  const ask = (count: number, now: boolean) => draft(
    `${now ? "Now suppose" : "Suppose"} this runs for ${plural(count, period)}. How much will you have paid in total${start ? ", with the one-time amount" : ""}?`,
    `${now ? "अब मान लीजिए" : "मान लीजिए"} ये ${count} ${hi.unit} चला। ${start ? "एक बार वाली रकम मिलाकर, " : ""}आप कुल कितने रुपये दे चुके होंगे?`,
    `${now ? "आता समजा" : "समजा"} हे ${count} ${mr.unit} चाललं. ${start ? "एकदाची रक्कम धरून, " : ""}तुम्ही एकूण किती रुपये भरलेले असतील?`,
  );
  const work = (count: number, fee: number, sum: number) => (start
    ? draft(
      `${plural(count, period)} at ${rs(price!)} come to ${rs(fee)}. Add the ${rs(start)} paid once, and it's ${rs(sum)}.`,
      `${n(price!)} रुपये के हिसाब से ${count} ${hi.unit} के ${n(fee)} रुपये हुए। एक बार वाले ${n(start)} रुपये जोड़िए, तो कुल ${n(sum)} रुपये।`,
      `${n(price!)} रुपयांप्रमाणे ${count} ${mr.of} ${n(fee)} रुपये झाले. एकदाचे ${n(start)} रुपये मिळवा, म्हणजे एकूण ${n(sum)} रुपये.`,
    )
    : draft(
      `It's ${rs(price!)} every ${period}, so ${plural(count, period)} cost ${rs(sum)}.`,
      `${hi.every} ${n(price!)} रुपये लगते हैं, तो ${count} ${hi.unit} के ${n(sum)} रुपये हुए।`,
      `${mr.every} ${n(price!)} रुपये लागतात, म्हणजे ${count} ${mr.of} ${n(sum)} रुपये झाले.`,
    ));
  const paying = (count: number, fee: number): Topic => ({ kind: "amount", figures: [price!, fee, ...(start ? [start] : [])], count, share: null });
  return {
    topics: { first: paying(a, fees.a), retry: paying(b, fees.b) },
    label: period === "month" ? draft("What you pay every month", "हर महीने का ख़र्च", "दर महिन्याचा खर्च") : draft("What you pay every year", "हर साल का ख़र्च", "दर वर्षाचा खर्च"),
    explain: start
      ? draft(`You pay ${rs(price!)} every ${period}, and ${rs(start)} once.`, `आपको ${hi.every} ${n(price!)} रुपये देने होंगे, और एक बार ${n(start)} रुपये अलग से।`, `तुम्हाला ${mr.every} ${n(price!)} रुपये भरावे लागतील, आणि एकदाच ${n(start)} रुपये वेगळे.`)
      : draft(`You pay ${rs(price!)} every ${period}.`, `आपको ${hi.every} ${n(price!)} रुपये देने होंगे।`, `तुम्हाला ${mr.every} ${n(price!)} रुपये भरावे लागतील.`),
    first: ask(a, false),
    retry: ask(b, true),
    reexplain: work(a, fees.a, total.a),
    answer: work(b, fees.b, total.b),
    asked: {
      first: { truth: total.a, near: [price!, total.b, ...(start ? [start, fees.a] : [])] },
      retry: { truth: total.b, near: [price!, total.a, ...(start ? [start, fees.b] : [])] },
    },
  };
}

function leaveEarly({ share, price, term }: Values): Made {
  if (!Number.isInteger(term) || term! < 4) throw new ClauseError("The minimum term has to be at least 4 months for this question.");
  if (share! > 100) throw new ClauseError("The share can't be more than 100%.");
  const used = { first: Math.round(term! / 4), retry: Math.floor(term! / 2) };
  const at = (months: number) => {
    const left = term! - months;
    return { months, left, all: left * price!, pay: percentOf(share!, left * price!) };
  };
  const [a, b] = [at(used.first), at(used.retry)];
  const mrAfter = (count: number) => `${count} ${count === 1 ? "महिन्यानंतर" : "महिन्यांनंतर"}`;
  const ask = ({ months }: typeof a, now: boolean) => draft(
    `${now ? "Now suppose" : "Suppose"} you leave after ${plural(months, "month")}. How much will you have to pay for leaving early?`,
    `${now ? "अब मान लीजिए" : "मान लीजिए"} आप ${months} महीने बाद छोड़ देते हैं। जल्दी छोड़ने के लिए कितने रुपये देने होंगे?`,
    `${now ? "आता समजा" : "समजा"} तुम्ही ${mrAfter(months)} सोडलं. लवकर सोडण्यासाठी किती रुपये द्यावे लागतील?`,
  );
  const work = ({ months, left, all, pay }: typeof a) => draft(
    `Leave after ${plural(months, "month")} and ${left} are left. Their fees come to ${rs(all)}, and ${share}% of that is ${rs(pay)}.`,
    `${months} महीने बाद छोड़ा, तो ${left} महीने बचे। उनकी फ़ीस ${n(all)} रुपये हुई, और उसका ${share} प्रतिशत ${n(pay)} रुपये है।`,
    `${mrAfter(months)} सोडलं, तर ${left} महिने उरले. त्यांची फी ${n(all)} रुपये झाली, आणि त्याचे ${share} टक्के म्हणजे ${n(pay)} रुपये.`,
  );
  const near = (here: typeof a, other: typeof a) => [price!, percentOf(share!, price!), other.pay, ...(share === 100 ? [] : [here.all])];
  const leaving = ({ left }: typeof a): Topic => ({ kind: "exit_fee", monthlyFee: price!, monthsLeft: left, termMonths: term!, sharePercent: share! });
  return {
    topics: { first: leaving(a), retry: leaving(b) },
    label: draft("Leaving early", "जल्दी छोड़ने पर", "लवकर सोडल्यास"),
    explain: draft(
      `The minimum is ${term} months. If you leave before that, you pay ${share}% of the fees for the months that are left.`,
      `कम से कम ${term} महीने रहना है। उससे पहले छोड़ने पर, बचे हुए महीनों की फ़ीस का ${share} प्रतिशत देना होगा।`,
      `कमीत कमी ${term} महिने राहायचं आहे. त्याआधी सोडलं, तर उरलेल्या महिन्यांच्या फीचे ${share} टक्के द्यावे लागतील.`,
    ),
    first: ask(a, false), retry: ask(b, true), reexplain: work(a), answer: work(b),
    asked: { first: { truth: a.pay, near: near(a, b) }, retry: { truth: b.pay, near: near(b, a) } },
  };
}

function cutFirst({ total, fee }: Values): Made {
  if (fee! >= total!) throw new ClauseError("The fee has to be smaller than the amount it is cut from.");
  const arrives = total! - fee!;
  // The retry needs an answer that nobody has said yet, so it asks about needing a little less.
  // A third at most, so it can't be mistaken for the answer.
  const size = 10 ** Math.floor(Math.log10(fee! / 3));
  const less = Math.floor(fee! / 3 / size) * size;
  const need = total! - less;
  const short = fee! - less;
  const cut = (needed: number): Topic => ({ kind: "course_fee", loan: total!, fee: fee!, arrives, needed, asksCover: false });
  return {
    topics: { first: cut(total!), retry: cut(need) },
    label: draft("What reaches you", "आप तक कितना पहुँचेगा", "तुमच्यापर्यंत किती पोहोचेल"),
    explain: draft(
      `The amount is ${rs(total!)}. But ${rs(fee!)} is cut before it reaches you.`,
      `रकम ${n(total!)} रुपये की है। लेकिन आप तक पहुँचने से पहले ${n(fee!)} रुपये कट जाएँगे।`,
      `रक्कम ${n(total!)} रुपये आहे. पण तुमच्यापर्यंत पोहोचण्याआधी ${n(fee!)} रुपये कापले जातील.`,
    ),
    first: draft("So how much money will actually reach you?", "तो असल में आप तक कितने रुपये पहुँचेंगे?", "मग प्रत्यक्षात तुमच्यापर्यंत किती रुपये पोहोचतील?"),
    retry: draft(
      `Now suppose you need ${rs(need)}. After the cut, how much will you be short?`,
      `अब मान लीजिए आपको ${n(need)} रुपये चाहिए। कटने के बाद कितने रुपये कम पड़ेंगे?`,
      `आता समजा तुम्हाला ${n(need)} रुपये हवे आहेत. कापल्यानंतर किती रुपये कमी पडतील?`,
    ),
    reexplain: draft(
      `${rs(fee!)} comes off the ${rs(total!)} before you get it. So ${rs(arrives)} reaches you.`,
      `${n(total!)} रुपये में से ${n(fee!)} रुपये पहले ही कट जाते हैं। इसलिए आप तक ${n(arrives)} रुपये पहुँचेंगे।`,
      `${n(total!)} रुपयांतून ${n(fee!)} रुपये आधीच कापले जातात. म्हणून तुमच्यापर्यंत ${n(arrives)} रुपये पोहोचतील.`,
    ),
    answer: draft(
      `You need ${rs(need)}, but ${rs(arrives)} reaches you. So you're ${rs(short)} short.`,
      `आपको ${n(need)} रुपये चाहिए, पर आप तक ${n(arrives)} रुपये पहुँचेंगे। इसलिए ${n(short)} रुपये कम पड़ेंगे।`,
      `तुम्हाला ${n(need)} रुपये हवे आहेत, पण ${n(arrives)} रुपये पोहोचतील. म्हणून ${n(short)} रुपये कमी पडतील.`,
    ),
    asked: { first: { truth: arrives, near: [total!, fee!] }, retry: { truth: short, quoted: [need], near: [total!, fee!, arrives, need, less] } },
  };
}

function percent({ share }: Values): Made {
  if (share! > 100) throw new ClauseError("The charge can't be more than 100%.");
  const base = share! < 0.5 ? { a: 100_000, b: 250_000 } : { a: 10_000, b: 25_000 };
  const pay = { a: percentOf(share!, base.a), b: percentOf(share!, base.b) };
  const ask = (amount: number, now: boolean) => draft(
    `${now ? "Now suppose" : "Suppose"} the amount is ${rs(amount)}. How much will the charge be?`,
    `${now ? "अब मान लीजिए" : "मान लीजिए"} रकम ${n(amount)} रुपये है। चार्ज कितने रुपये होगा?`,
    `${now ? "आता समजा" : "समजा"} रक्कम ${n(amount)} रुपये आहे. चार्ज किती रुपये होईल?`,
  );
  const work = (amount: number, charge: number) => draft(
    `${share}% means ${rs(share!)} on every ₹100. On ${rs(amount)}, that's ${rs(charge)}.`,
    `${share} प्रतिशत, यानी हर 100 रुपये पर ${n(share!)} रुपये। ${n(amount)} रुपये पर ${n(charge)} रुपये हुए।`,
    `${share} टक्के, म्हणजे दर 100 रुपयांवर ${n(share!)} रुपये. ${n(amount)} रुपयांवर ${n(charge)} रुपये झाले.`,
  );
  const sharing = (amount: number): Topic => ({ kind: "amount", figures: [], count: null, share: { percent: share!, of: amount } });
  return {
    topics: { first: sharing(base.a), retry: sharing(base.b) },
    label: draft("The charge", "चार्ज", "चार्ज"),
    explain: draft(`The charge is ${share}% of the amount.`, `चार्ज, रकम का ${share} प्रतिशत है।`, `चार्ज रकमेच्या ${share} टक्के आहे.`),
    first: ask(base.a, false), retry: ask(base.b, true), reexplain: work(base.a, pay.a), answer: work(base.b, pay.b),
    asked: { first: { truth: pay.a, quoted: [base.a], near: [base.a, pay.b] }, retry: { truth: pay.b, quoted: [base.b], near: [base.b, pay.a] } },
  };
}

const MAKE: Readonly<Record<ClauseKind, (values: Values, clause: Clause) => Made>> = {
  each_time: eachTime, repeats, leave_early: leaveEarly, cut_first: cutFirst, percent,
};

const LABELS: Readonly<Record<string, Script>> = {
  charge: draft("Charge, each time", "चार्ज, हर बार", "चार्ज, प्रत्येक वेळी"),
  month: draft("Every month", "हर महीने", "दर महिन्याला"),
  year: draft("Every year", "हर साल", "दर वर्षी"),
  start: draft("Paid once", "सिर्फ़ एक बार", "फक्त एकदाच"),
  term: draft("Minimum time", "कम से कम समय", "कमीत कमी काळ"),
  leave_early: draft("Leaving early, share of the remaining fees", "जल्दी छोड़ने पर, बची फ़ीस का हिस्सा", "लवकर सोडल्यास, उरलेल्या फीचा हिस्सा"),
  percent: draft("Charge, share of the amount", "चार्ज, रकम का हिस्सा", "चार्ज, रकमेचा हिस्सा"),
  total: draft("Amount", "रकम", "रक्कम"),
  fee: draft("Cut first", "पहले कटेगा", "आधी कापले जातील"),
};

/** What the pen writes beside each figure. */
const NOTES: Readonly<Record<string, Localized>> = {
  charge: { en: "Every time", hi: "हर बार", mr: "प्रत्येक वेळी" },
  month: { en: "Every month", hi: "हर महीने", mr: "दर महिन्याला" },
  year: { en: "Every year", hi: "हर साल", mr: "दर वर्षी" },
  start: { en: "Once", hi: "एक बार", mr: "एकदाच" },
  term: { en: "At least this long", hi: "कम से कम इतना", mr: "कमीत कमी इतके" },
  leave_early: { en: "Of the fees left", hi: "बची फ़ीस का", mr: "उरलेल्या फीचे" },
  percent: { en: "Of the amount", hi: "रकम का", mr: "रकमेचे" },
  total: { en: "The full amount", hi: "पूरी रकम", mr: "पूर्ण रक्कम" },
  fee: { en: "Cut first", hi: "पहले कटेंगे", mr: "आधी कापतात" },
};
const EVENT_LABELS: Readonly<Record<ClauseEvent, Script>> = {
  missed_payment: draft("Each missed payment", "हर बार भुगतान चूकने पर", "प्रत्येक वेळी पेमेंट चुकल्यास"),
  bounced_payment: draft("Each bounced payment", "हर बार भुगतान बाउंस होने पर", "प्रत्येक वेळी पेमेंट बाउंस झाल्यास"),
  missed_booking: draft("Each missed booking", "हर बार बुकिंग चूकने पर", "प्रत्येक वेळी बुकिंग चुकल्यास"),
  late_day: draft("Each day late", "हर एक दिन की देरी पर", "उशिराच्या प्रत्येक दिवशी"),
  other: LABELS.charge!,
};

/** The fewest words around the figure that occur once in the terms, so the pen can only point at the right place. */
function pointAtFigure(terms: string, { line, text }: FoundFigure): string {
  const once = (words: string) => terms.indexOf(words) === terms.lastIndexOf(words);
  let start = line.indexOf(text);
  let end = start + text.length;
  while (!once(line.slice(start, end)) && (start > 0 || end < line.length)) {
    const next = line.indexOf(" ", end + 1);
    if (end < line.length) end = next < 0 ? line.length : next;
    else start = Math.max(0, line.lastIndexOf(" ", start - 2) + 1);
  }
  return line.slice(start, end).trim();
}

export interface BuiltClause {
  readonly warnings: readonly string[];
  readonly made: Made;
  readonly quotes: readonly Quote[];
  readonly figures: Readonly<Record<string, FoundFigure>>;
}

/** Checks one clause against the terms and writes its question. Throws a ClauseError that says what to change. */
export function buildClause(terms: string, clause: Clause): BuiltClause {
  const figures: Record<string, FoundFigure> = {};
  const quotes: Quote[] = [];
  for (const { name, unit, optional } of CLAUSE_SLOTS[clause.kind]) {
    const given = clause.figures[name];
    if (!given) {
      if (optional) continue;
      throw new ClauseError("Choose every figure this question needs.");
    }
    const found = linesOf(terms).includes(given.line) ? figuresIn(given.line).find((figure) => figure.unit === unit && figure.value === given.value) : undefined;
    if (!found) throw new ClauseError("A figure is no longer in the terms. Choose it again.");
    figures[name] = found;
    if (!quotes.some(({ text }) => text === given.line)) {
      try {
        quotes.push(locateQuote(terms, given.line));
      } catch {
        throw new ClauseError(`This sentence appears more than once, so Yaani can't point to one place: “${given.line}”`);
      }
    }
  }
  const values = Object.fromEntries(Object.entries(figures).map(([name, { value }]) => [name, value]));
  const made = MAKE[clause.kind](values, clause);
  for (const { truth, near } of [made.asked.first, made.asked.retry]) {
    // A bare number up to 12 is heard as a count, as in "for two".
    if (!Number.isInteger(truth) || truth <= 12) throw new ClauseError("The answer has to be a whole number of rupees above ₹12, so this clause can't be asked about yet.");
    if (near.some((amount) => amount === truth)) throw new ClauseError("Two different amounts come out the same here, so a wrong idea could pass. Yaani can't ask about this clause.");
  }
  const mismatch = mismatchIn(clause);
  const warnings = [
    ...(mismatch ? [mismatch] : []),
    ...(clause.kind === "each_time" && !mismatch && !EVERY_TIME.test(figures.charge!.line) ? ["This sentence doesn't clearly say that the charge applies every time. Check that it does."] : []),
    ...(quotes.some(({ text }) => LIMITS.test(text)) ? ["This sentence has a limit, tax or condition that the question doesn't mention. Check that the answer is still right."]
      : TAX_ON_TOP.test(terms) ? ["Your terms add tax on top. This question uses the amount before tax."] : []),
  ];
  return { made, quotes, figures, warnings };
}

/** 2% is close enough, unless that would reach another amount the person may mean. */
const tolerance = ({ truth, near }: Asked): number => Math.min(truth * 0.02, ...near.map((amount) => Math.abs(amount - truth) / 4));

function versionOf(question: string, asked: Asked, topic: Topic): CheckVersion {
  const amount: AmountQuestion = {
    question, topic, truth: asked.truth, acceptedAmounts: [asked.truth],
    gaps: [{ amount: asked.truth, rupees: tolerance(asked) }],
    quotedAmounts: asked.quoted ?? [], nearMissAmounts: [], nearMissReply: null, knownMistakes: [], rubric: null,
  };
  return { ...amount, kind: "amount", expectedYesNo: null, rubric: "", followUp: amount, prismOutage: amount };
}

export interface DocInput {
  readonly id: string;
  readonly company: string;
  readonly terms: string;
  readonly clauses: readonly Clause[];
}

/** A document the widget can run: what the browser may see, and what only the server may. */
export interface CheckDoc {
  readonly pub: PublicDoc;
  readonly fixture: ServerFixture;
  /** Facts listed at the end. */
  readonly shown: readonly string[];
}

export function buildDoc({ id, company, terms, clauses }: DocInput): CheckDoc {
  if (clauses.length === 0) throw new ClauseError("Add at least one clause.");
  if (clauses.length > MAX_CLAUSES) throw new ClauseError(`A check can have up to ${MAX_CLAUSES} clauses.`);
  const facts: Record<string, Fact> = {};
  const scripts: Record<string, Script> = {};
  const pointers: Record<string, readonly Pointer[]> = {};
  const steps: Step[] = [];
  const labels: PublicStep[] = [];
  const lines = new Set<string>();

  clauses.forEach((clause, i) => {
    const key = (name: string) => `c${i + 1}.${name}`;
    const { made, quotes, figures } = buildClause(terms, clause);
    const main = `${clause.kind}|${quotes.map(({ text }) => text).join("|")}`;
    if (lines.has(main)) throw new ClauseError("The same clause is there twice.");
    lines.add(main);
    for (const name of ["explain", "first", "retry", "reexplain", "answer"] as const) scripts[key(name)] = made[name];

    // A share or a price means different things in different clauses, so its words come from the clause.
    const wordsFor = (name: string) => (name === "share" ? clause.kind : name === "price" ? (clause.period ?? "month") : name);
    const marks = Object.entries(figures).map(([name, figure]): Pointer => ({
      at: figure.unit === "rupees" ? n(figure.value) : String(figure.value),
      words: pointAtFigure(terms, figure), mark: "circle", note: NOTES[wordsFor(name)]!,
    }));
    for (const name of ["explain", "reexplain", "answer"] as const) {
      const said = Object.values(made[name].text);
      const seen = marks.filter(({ at }) => said.every((text) => text.includes(at as string)));
      if (seen.length > 0) pointers[key(name)] = seen;
    }
    for (const [name, { value, unit, line }] of Object.entries(figures)) {
      const label = name === "charge" ? EVENT_LABELS[clause.event ?? "other"] : LABELS[wordsFor(name)]!;
      facts[key(name)] = { kind: "stated", label, value, unit, quotes: quotes.filter(({ text }) => text === line) };
    }
    const check: CheckStep = {
      id: key("check"), kind: "check", reexplain: key("reexplain"), finalAnswer: key("answer"), quotes,
      first: versionOf(key("first"), made.asked.first, made.topics.first),
      retry: versionOf(key("retry"), made.asked.retry, made.topics.retry),
    };
    steps.push({ id: key("explain"), kind: "explain", script: key("explain"), quotes }, check);
    labels.push({ id: key("explain"), kind: "explain", label: made.label }, { id: key("check"), kind: "check", label: made.label });
  });

  const one = clauses.length === 1;
  const done = draft(
    one ? "You worked out what this costs before agreeing to it." : `You worked out all ${clauses.length} of these costs before agreeing to them.`,
    one ? "मंज़ूरी देने से पहले, आपने ख़ुद हिसाब लगाया कि इसमें कितने पैसे लगेंगे।" : `मंज़ूरी देने से पहले, आपने ख़ुद इन ${clauses.length} बातों का हिसाब लगाया।`,
    one ? "मंजुरी देण्याआधी, यात किती पैसे लागतील याचा हिशोब तुम्ही स्वतः केला." : `मंजुरी देण्याआधी, या ${clauses.length} गोष्टींचा हिशोब तुम्ही स्वतः केला.`,
  );
  const title = draft(company, company, company);
  return {
    pub: { id, company, fictional: false, title, offer: title, terms, steps: labels },
    fixture: { id, terms, facts, scripts, steps, pointers, headlines: { expected_more: done, expected_less: done, right: done, no_number: done } },
    shown: Object.keys(facts),
  };
}


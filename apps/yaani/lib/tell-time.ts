// Somebody was asked for the total that they pay, and said until when or for how long instead. That is worth an answer of its own: code
// checks it against the paper, and then asks for the total again. It never says the total.
import { FIRST } from "./ask-loan";
import type { Clock } from "./ask-schedule";
import { addMonths, addYears, dayIn, dayText, isBareDay, type Day } from "./day";
import { loanPlan } from "./loan-plan";
import { loanPlanText } from "./loan-plan-text";
import { lastOne } from "./loan-say";
import { lastPayment } from "./plan-say";
import { planText } from "./plan-text";
import { policyPlan } from "./policy-plan";
import { policySums } from "./policy-sums";
import { monthsIn, saysTime, yearsIn } from "./spoken-time";
import { line } from "./summary";
import type { Asked, SummaryLang } from "./summary-view";

// The Hindi and Marathi are drafts until fluent speakers check them.
const TEXT = {
  en: {
    title: "That is a time, not the total", yes: "Yes.", no: "No.", almost: "Not quite.", total: "Now tell me the whole amount in rupees.",
    years: (n: number) => `You pay for ${n === 1 ? "1 year" : `${n} years`}.`, months: (n: number) => `You pay for ${n === 1 ? "1 month" : `${n} months`}.`,
    needStart: "Tell me the date the policy started, and I'll check that.", needFirst: "Tell me the date of the first instalment, and I'll check that.",
  },
  hi: {
    title: "ये समय है, कुल पैसा नहीं", yes: "हाँ।", no: "नहीं।", almost: "बिल्कुल ऐसा नहीं है।", total: "अब पूरी रक़म रुपयों में बताइए।",
    years: (n: number) => `आपको ${n} साल तक भरना है।`, months: (n: number) => `आपको ${n} महीने तक भरना है।`,
    needStart: "पॉलिसी किस तारीख़ को शुरू हुई थी, ये बताइए, तो मैं जाँच लूँगी।", needFirst: "पहली किस्त की तारीख़ बताइए, तो मैं जाँच लूँगी।",
  },
  mr: {
    title: "ही वेळ आहे, एकूण पैसे नाहीत", yes: "हो.", no: "नाही.", almost: "अगदी तसं नाही.", total: "आता पूर्ण रक्कम रुपयांत सांगा.",
    years: (n: number) => `तुम्हाला ${n} वर्षं भरायचं आहे.`, months: (n: number) => `तुम्हाला ${n} महिने भरायचं आहे.`,
    needStart: "पॉलिसी कोणत्या तारखेला सुरू झाली ते सांगा, म्हणजे मी तपासेन.", needFirst: "पहिल्या हप्त्याची तारीख सांगा, म्हणजे मी तपासेन.",
  },
} as const;

/** What a policy and a loan have in common here. */
interface Paying {
  readonly quote: string;
  readonly isRightSpan: (words: string) => boolean;
  readonly span: string;
  readonly start: Day | null;
  readonly lastDay: (start: Day) => Day;
  readonly sayLast: (start: Day) => string | null;
  readonly began: (day: string) => string;
  readonly need: string;
  /** Words that make a date the first one. */
  readonly starts: RegExp;
  /** How much of a date it takes to count from. */
  readonly least: number;
}

const BEGAN = /\b(?:start(?:ed|s)?|began|begun|shuru)\b|शुरू|सुरू/iu;
function payingOf(paper: string, lang: SummaryLang, today: Day): Paying | null {
  const t = TEXT[lang];
  const sums = policySums(paper);
  if (sums) {
    const { years, quotes } = sums.pays;
    return {
      quote: quotes.at(-1)!, span: t.years(years), isRightSpan: (words) => yearsIn(words, lang) === years, start: policyPlan(paper)?.start ?? null,
      lastDay: (start) => addYears(start, years - 1), sayLast: (start) => lastPayment({ sums }, { start, today }, lang),
      began: planText[lang].began, need: t.needStart, starts: BEGAN, least: "2015".length,
    };
  }
  const loan = loanPlan(paper);
  return loan && {
    quote: loan.quotes.pays.at(-1)!, span: t.months(loan.months), isRightSpan: (words) => monthsIn(words, lang) === loan.months, start: loan.first,
    lastDay: (start) => addMonths(start, loan.months - 1), sayLast: (start) => lastOne(loan, { start, today }, lang),
    began: loanPlanText[lang].began, need: t.needFirst, starts: FIRST, least: "2015-03".length,
  };
}

export function replyToTime(paper: string, words: string, lang: SummaryLang, { today, start: earlier }: Clock): Asked | null {
  const paying = saysTime(words, lang) ? payingOf(paper, lang, today) : null;
  if (!paying) return null;
  const t = TEXT[lang];
  const reply = (sentences: readonly (string | null)[], start?: Day): Asked =>
    ({ question: words, quotes: [paying.quote], line: line(lang, t.title, sentences.filter(Boolean).join(" ")), outcome: "answered", ...(start ? { start } : {}) });
  const day = dayIn(words, lang);
  if (!day) return reply([paying.isRightSpan(words) ? t.yes : t.no, paying.span, t.total]);

  const isUsable = (each: Day | null): each is Day => each !== null && each.length >= paying.least;
  const known = [paying.start, earlier].find(isUsable) ?? null;
  // Somebody who has just been told that the start is needed says only a date, and it has come already.
  const isStart = !paying.start && isUsable(day) && day <= today.slice(0, day.length) && (paying.starts.test(words) || (!known && isBareDay(words, lang)));
  if (isStart) return reply([paying.began(dayText(day, lang)), paying.sayLast(day), t.total], day);
  // One thing at a time: the date first, and then the total.
  if (!known) return reply([paying.span, paying.need]);
  const last = paying.lastDay(known);
  // Only as exact as the less exact of the two.
  const exact = Math.min(day.length, last.length);
  return reply([day.slice(0, exact) === last.slice(0, exact) ? t.yes : t.almost, paying.sayLast(known) ?? paying.span, t.total]);
}

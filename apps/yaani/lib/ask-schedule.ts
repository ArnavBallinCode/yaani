// Questions about a policy's dates, time and money need sums, and a model may not do one. A policy's own rows have every figure, so code
// works the answer out. Prism only tells what was asked. Null if it was something else, such as tax, or if the paper leaves a doubt.
import { bonusText } from "./bonus-text";
import { dayIn, isBareDay, yearsSince, type Day } from "./day";
import { sayBy, sayByDay, sayDates, sayEnd, sayFirst, sayGrowth, sayLeaving, sayMonth, sayRecovered, sayUntil, type When } from "./plan-say";
import { planText } from "./plan-text";
import { clarifyPayout, exitIntent, surrenderTiming } from "./policy-exit";
import { bonusOf, bonusRateIn, sayBonus, type Bonus } from "./policy-bonus";
import { leavingRules, policyPlan, type Plan } from "./policy-plan";
import { coverOnDeath, policySums, sayCover, sayGets, sayPays, saySums, IF_ALL_PAID, SUM_TITLES, type PolicySums } from "./policy-sums";
import type { Sarvam } from "./sarvam";
import { yearsIn } from "./spoken-time";
import { line } from "./summary";
import type { Asked, SummaryLang } from "./summary-view";

/** What code can work out. */
const OURS = {
  start: "When, on which date, or after how many years the customer starts to get money.",
  until: "Until when or for how many years the customer has to pay, or when the last payment is.",
  ends: "When the policy ends, or how many years it lasts.",
  recover: "When the customer will have got back as much money as they paid.",
  growth: "What interest, percentage or yearly growth the money earns, or whether it is better than a bank deposit.",
  month: "How much the yearly payment comes to per month, or how much to save each month for it.",
  by: "How much the customer will have paid or received by a time that they name, such as after 5 years, or until today.",
  leave: "How much money the customer gets back or loses if they stop paying or leave the policy early.",
  pays: "How much the customer has to pay, each year or in all.",
  gets: "How much money the customer gets back, each year or in all.",
  both: "Two things together: what the customer pays and what they get back.",
  gain: "Whether the customer makes a profit or a loss overall.",
  death: "How much money the family gets if the insured person dies.",
  began: "Nothing. It only says on which date or in which year the policy started.",
} as const;
export type Wanted = keyof typeof OURS;
/** What needs the paper to be read. */
const NOT_OURS = {
  bonus: "Something about bonuses, such as how much they are or when they come.",
  cover: "Something about the insurance cover or a claim, such as when it starts or what it includes.",
  mode: "Whether they can pay in another way, such as every month instead of once a year.",
  late: "What happens if a payment is late or missed.",
  cancel: "How, or within how many days, to cancel or return the policy.",
  extra: "Something about tax, fees, commission, a loan, documents, names or changes to the policy.",
  other: "Anything else, such as whether the money is safe or whom to call.",
} as const;
const OPTIONS = { ...OURS, ...NOT_OURS };
type Odds = Partial<Record<keyof typeof OPTIONS, number>>;

const SURE = 0.5;
/** Two of ours can share the odds, such as when money comes and how much. Either is then better than none, if it is surely one of ours. */
const LIKELIEST = 0.3;
const SURELY_OURS = 0.7;

const DIES = /\b(?:die|dies|died|death|dead|passes? away|mar (?:gaya|gayi|jaye|jaun)|maut)\b|मृत्यु|मृत्यू|मौत|मर ग|मर जा|नहीं रह|वारल|वारला/iu;
const BONUS_OR_COVER = /bonus|\bclaim|\bcover|क्लेम|insured from|बोनस|कवर|विमा (?:कधी|कव)|बीमा (?:कब|कव)/iu;
const ASKS_BOTH = /\bpay\b[^.?]*\band how much\b[^.?]*\bget\b|भर[^.?।]*(?:और|आणि) (?:कितना|कितने|किती)[^.?।]*(?:मिल|मिळ)/iu;
export const ASKS_WHEN = /\bwhen\b|\bwhich (?:year|date|day|month)\b|\bdate\b|\bkab\b|\bkis (?:din|saal|tarikh)\b|कब|कधी|केव्हा|तारीख|डेट|किस (?:दिन|साल)|कितने साल बाद|किती वर्षांनी/iu;
const ASKS_RATE = /%|per ?cent|percent|interest|\breturns? (?:per|rate)|\brate\b|\bFD\b|fixed deposit|ब्याज|व्याज|परसेंट|प्रतिशत|टक्के|एफ़?डी/iu;

export const TODAY = /\b(?:so far|till now|until now|until today|till today|ab tak|abhi tak|already)\b|अब तक|अभी तक|आज तक|आतापर्यंत|आत्तापर्यंत|आजपर्यंत/iu;
/** What was asked. The odds are Prism's, and code corrects what the words themselves settle. */
export function wantedFrom(odds: Odds, question: string, lang: SummaryLang): Wanted | null {
  const ours = (Object.keys(OURS) as Wanted[]).toSorted((a, b) => (odds[b] ?? 0) - (odds[a] ?? 0));
  const others = Object.keys(NOT_OURS).reduce((sum, name) => sum + (odds[name as keyof Odds] ?? 0), 0);
  const best = ours[0]!;
  const chance = odds[best] ?? 0;
  if (DIES.test(question)) return (odds.death ?? 0) + (odds.by ?? 0) + (odds.gets ?? 0) >= SURE ? "death" : null;
  if (ASKS_BOTH.test(question) && 1 - others >= SURELY_OURS && !BONUS_OR_COVER.test(question)) return "both";
  if (chance < SURE && (chance < LIKELIEST || 1 - others < SURELY_OURS)) return null;
  if (BONUS_OR_COVER.test(question)) return null;
  const named = yearsIn(question, lang);
  if (ASKS_RATE.test(question) && (best === "gets" || best === "gain")) return "growth";
  if (best === "gets" && ASKS_WHEN.test(question) && named === null) return "start";
  // A time makes it a question about that time, and without one there is no "by then".
  if ((best === "pays" || best === "gets") && (named !== null || TODAY.test(question))) return "by";
  if (best === "by" && named === null && !isTimeNamed(question, lang)) return "both";
  return best;
}
const HOW_MUCH_BONUS = /(?:how much|how many|what|kitna|kitne|कितन|किती)[^.?।]*(?:bonus|बोनस)|(?:bonus|बोनस)[^.?।]*(?:how much|rate|kitna|kitne|कितन|किती|दर\b)/iu;
const isAboutBonus = (odds: Odds, question: string) => HOW_MUCH_BONUS.test(question) && !ASKS_WHEN.test(question) && (odds.bonus ?? 0) + (odds.gets ?? 0) + (odds.growth ?? 0) >= SURE;
const isTimeNamed = (question: string, lang: SummaryLang) => TODAY.test(question) || dayIn(question, lang) !== null;

const TIMES: readonly Wanted[] = ["start", "until", "ends", "recover", "began"];
export interface Clock {
  readonly today: Day;
  /** The day that the policy started, if the person has said it before. */
  readonly start: Day | null;
}
type Said = Pick<Asked, "quotes"> & { readonly title: string; readonly text: string };

/** Answers that need to know when the money moves. */
function fromPlan(wanted: Wanted, plan: Plan, text: string, question: string, when: When, lang: SummaryLang): Said | null {
  const { titles } = planText[lang];
  const { pays, gets } = plan.sums;
  const rows = [...new Set([...pays.quotes, ...gets.quotes])];
  const said = (words: string | null, quotes: readonly string[]): Said | null => (words && wanted in titles ? { title: titles[wanted as keyof typeof titles], text: words, quotes: [...new Set(quotes)] } : null);
  const years = yearsIn(question, lang);
  switch (wanted) {
    case "start": return said(sayFirst(plan, when, lang), [...plan.quotes, ...gets.quotes]);
    case "until": return said(sayUntil(plan, when, lang), pays.quotes);
    case "ends": return said(sayEnd(plan, when, lang), plan.quotes.slice(0, 1));
    case "began": return when.start ? said(sayDates(plan, { ...when, start: when.start }, lang), [...plan.quotes, ...pays.quotes]) : null;
    case "recover": return said(sayRecovered(plan, when, lang), [...rows, ...plan.quotes]);
    case "growth": return said(sayGrowth(plan, lang), [...rows, ...plan.quotes]);
    case "by": {
      if (years !== null) return said(sayBy(plan, years, lang), [...rows, ...plan.quotes]);
      const day = TODAY.test(question) ? when.today : dayIn(question, lang);
      if (day && !when.start) return said(`${sayPays(plan.sums, lang)} ${planText[lang].askStartSum}`, pays.quotes);
      return day && when.start ? said(sayByDay(plan, when.start, day, lang), [...rows, ...plan.quotes]) : null;
    }
    case "leave": {
      const rules = leavingRules(text);
      const found = rules && sayLeaving(plan, rules, years, lang);
      return found ? said(found.text, [...found.quotes, ...pays.quotes]) : null;
    }
    default: return null;
  }
}

/** The day that somebody says the policy started. Only a day that has come, unless that is all they said. */
function startIn(question: string, wanted: Wanted, today: Day, lang: SummaryLang): Day | null {
  const day = TIMES.includes(wanted) ? dayIn(question, lang) : null;
  return day && (wanted === "began" || yearsSince(day, today) >= 0) ? day : null;
}

/** What leaving early costs, for somebody who has not asked. Null unless the paper settles it. */
export function fromLeaving(text: string, question: string, lang: SummaryLang): Asked | null {
  const [plan, rules] = [policyPlan(text), leavingRules(text)];
  const found = plan && rules && sayLeaving(plan, rules, null, lang);
  return found ? { question, quotes: found.quotes, line: line(lang, planText[lang].titles.leave, found.text), outcome: "answered" } : null;
}

/** What the bonus could add at the rate that they were told, beside what is fixed. */
const fromBonus = (bonus: Bonus, { gets }: PolicySums, question: string, rate: number | null, lang: SummaryLang): Asked => ({
  question, quotes: [...new Set([...bonus.quotes, ...gets.quotes])], line: line(lang, bonusText[lang].title, sayBonus(bonus, gets.total, rate, lang)), outcome: "answered",
});

/** A static example can use the same decisions with no classifier. Only explicit choices can proceed then. */
export async function fromSchedule(sarvam: Sarvam | null, text: string, question: string, lang: SummaryLang, clock: Clock, original = question): Promise<Asked | null> {
  const sums = policySums(text);
  if (!sums) return null;
  const when = ASKS_WHEN.test(question);
  // A rewrite can lose “break” and leave just “when”. Check the person's words first.
  const intent = exitIntent(original, lang, ASKS_WHEN.test(original)) ?? (original === question ? null : exitIntent(question, lang, when));
  if (intent === "paper") return null;
  if (intent === "clarify") return clarifyPayout(question, lang);
  if (intent === "timing") return surrenderTiming(text, question, lang, sums.pays.years);
  const bonus = bonusOf(text);
  const told = bonus && bonusRateIn(question, lang);
  if (bonus && told !== null) return fromBonus(bonus, sums, question, told, lang);
  if (!sarvam && !intent) return null;
  const odds = !sarvam || intent || isBareDay(question, lang) ? null : await sarvam.pick({ question }, "A customer asks this about their savings policy. What do they want to know?", OPTIONS);
  if (bonus && odds && isAboutBonus(odds, question)) return fromBonus(bonus, sums, question, null, lang);
  // Don't turn a split vote on leaving versus receiving into a calendar date.
  if (odds && when && (odds.leave ?? 0) >= LIKELIEST && (odds.start ?? 0) + (odds.gets ?? 0) >= LIKELIEST) {
    return clarifyPayout(question, lang);
  }
  const wanted = intent ?? (odds ? wantedFrom(odds, question, lang) : "began");
  if (wanted === "leave" && when) return surrenderTiming(text, question, lang, sums.pays.years);
  if (!wanted) return null;
  /** Without a rate the bonus can't be counted, so whoever asks what comes back is told how to have it added. */
  const more = bonus?.base ? ` ${bonus.rate === null ? bonusText[lang].askRate : sayBonus(bonus, sums.gets.total, null, lang)}` : "";
  const said = startIn(question, wanted, clock.today, lang);
  const answer = ({ title, text: words, quotes }: Said): Asked => ({ question, quotes, line: line(lang, title, words), outcome: "answered", ...(said ? { start: said } : {}) });
  const titles = SUM_TITLES[lang];
  const rows = [...sums.pays.quotes, ...sums.gets.quotes];
  switch (wanted) {
    case "pays": return answer({ title: titles.pays, text: sayPays(sums, lang), quotes: sums.pays.quotes });
    case "gets": return answer({ title: titles.gets, text: `${IF_ALL_PAID[lang]} ${sayGets(sums, lang)}${more}`, quotes: sums.gets.quotes });
    case "both": return answer({ title: titles.each, text: `${sayPays(sums, lang)} ${IF_ALL_PAID[lang]} ${sayGets(sums, lang)}${more}`, quotes: rows });
    case "gain": return answer({ title: titles.both, text: `${saySums(sums, lang)}${more}`, quotes: rows });
    case "month": return answer({ title: planText[lang].titles.month, text: sayMonth(sums, lang), quotes: sums.pays.quotes });
    case "death": {
      const cover = coverOnDeath(text);
      return cover && answer({ title: titles.cover, text: sayCover(cover, lang), quotes: [cover.quote] });
    }
    default: {
      const plan = policyPlan(text);
      // What the person says now counts before what they said earlier, and the paper's own date before both.
      const found = plan && fromPlan(wanted, plan, text, question, { today: clock.today, start: plan.start ?? said ?? clock.start }, lang);
      if (found) return answer(found);
      // How long they pay is known even where the length of the policy is not.
      return wanted === "until" ? answer({ title: titles.pays, text: sayPays(sums, lang), quotes: sums.pays.quotes }) : null;
    }
  }
}

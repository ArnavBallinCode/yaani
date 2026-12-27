// Puts what policy-plan.ts worked out into short sentences. Without the day that the policy started, it counts in years and asks for the day.
import { addYears, dayText, timeTo, yearsSince, type Day } from "./day";
import { money } from "./own-offer";
import { growth, leaveAfter, recoveredAfter, standing, type LeavingRules, type Plan } from "./policy-plan";
import { sayPays, type PolicySums } from "./policy-sums";
import { planText } from "./plan-text";
import type { SummaryLang } from "./summary-view";

export interface When {
  readonly start: Day | null;
  readonly today: Day;
}
const MONTHS = 12;
const rupees = (paise: number) => money(paise / 100);
const say = (...sentences: readonly (string | null | undefined | false)[]) => sentences.filter(Boolean).join(" ");
export const on = (day: Day, lang: SummaryLang) => planText[lang].on(dayText(day, lang), day.length === 10);
/** True once a day is over. A month or a year is over only when the next one has begun. */
export const isPast = (day: Day, today: Day) => day < today.slice(0, day.length);
export function wait(day: Day, today: Day, lang: SummaryLang): string | null {
  const left = timeTo(day, today);
  return left && planText[lang].wait(left.years, left.months);
}

/** The first money, with its date if the start is known, and how it comes after that. */
export function sayFirst(plan: Plan, { start, today }: When, lang: SummaryLang): string {
  const t = planText[lang];
  const { gets } = plan.sums;
  const how = gets.years === null ? t.once(rupees(gets.each)) : t.yearly(rupees(gets.each), gets.years);
  if (!start) return say(plan.isExact ? t.first(plan.first) : t.firstIn(plan.first), how, t.onlyIf, t.askStart);
  const day = addYears(start, plan.first);
  if (!plan.isExact) return say(t.firstBetween(dayText(addYears(start, plan.first - 1), lang), dayText(day, lang)), how, t.onlyIf);
  if (!isPast(day, today)) return say(t.firstOn(on(day, lang)), wait(day, today, lang), how, t.onlyIf);
  const next = Array.from({ length: gets.years ?? 1 }, (_, i) => addYears(start, plan.first + i)).find((each) => !isPast(each, today));
  return say(t.firstWas(on(day, lang)), next && t.nextOn(on(next, lang)), how, t.onlyIf);
}
export function lastPayment({ sums: { pays } }: Pick<Plan, "sums">, { start, today }: When, lang: SummaryLang): string {
  const t = planText[lang];
  if (!start || pays.years === 1) return t.lastPay(pays.years - 1);
  const day = addYears(start, pays.years - 1);
  return isPast(day, today) ? t.lastPayWas(on(day, lang)) : t.lastPayOn(on(day, lang));
}
function ending({ term }: Plan, { start, today }: When, lang: SummaryLang): string | null {
  const day = start && addYears(start, term);
  return day && planText[lang][isPast(day, today) ? "endedOn" : "endsOn"](on(day, lang));
}
export const sayUntil = (plan: Plan, when: When, lang: SummaryLang): string => say(sayPays(plan.sums, lang), lastPayment(plan, when, lang), !when.start && plan.sums.pays.years > 1 && planText[lang].askStart);
export const sayEnd = (plan: Plan, when: When, lang: SummaryLang): string => say(planText[lang].lasts(plan.term), ending(plan, when, lang) ?? planText[lang].askStart);
/** Every date at once, for somebody who has just said when it started. */
export const sayDates = (plan: Plan, when: When & { readonly start: Day }, lang: SummaryLang): string =>
  say(planText[lang].began(dayText(when.start, lang)), lastPayment(plan, when, lang), sayFirst(plan, when, lang), planText[lang].lasts(plan.term), ending(plan, when, lang));

export function sayRecovered(plan: Plan, { start }: When, lang: SummaryLang): string {
  const t = planText[lang];
  const { pays, gets } = plan.sums;
  const after = recoveredAfter(plan);
  if (after === null) return say(t.neverBack(rupees(pays.total), rupees(gets.total)), t.onlyIf);
  return say(t.back(rupees(pays.total), after), start && t.thatIs(on(addYears(start, after), lang)), t.onlyIf);
}
export function sayGrowth(plan: Plan, lang: SummaryLang): string {
  const t = planText[lang];
  const { pays, gets } = plan.sums;
  const rate = growth(plan);
  return say(rate ? t.grows(rate) : t.noGrowth(rupees(pays.total), rupees(gets.total)), t.compare);
}
/** Rounded up to a rupee, so that twelve of them are always enough. */
export const sayMonth = ({ pays }: PolicySums, lang: SummaryLang): string => planText[lang].month(rupees(pays.each), money(Math.ceil(pays.each / 100 / MONTHS)));

export function sayBy(plan: Plan, years: number, lang: SummaryLang): string {
  const { paid, got } = standing(plan, years);
  return say(planText[lang].by(years, rupees(paid)), planText[lang].got(got ? rupees(got) : null), planText[lang].onlyIf);
}
/** The same for a day of the calendar, or for today. Null if the policy had not started. */
export function sayByDay(plan: Plan, start: Day, day: Day, lang: SummaryLang): string | null {
  // Only as exact as the less exact of the two.
  const known = Math.min(start.length, day.length);
  const since = yearsSince(start.slice(0, known), day.slice(0, known));
  if (since < 0) return null;
  // The payment for a year is due on its first day.
  const { paid } = standing(plan, since + 1);
  const { got } = standing(plan, since);
  return say(planText[lang].byDay(on(day.slice(0, known), lang), rupees(paid)), planText[lang].got(got ? rupees(got) : null), planText[lang].onlyIf);
}

/** What comes back to somebody who leaves after some years, or, if they name none, at the earliest and at the latest that the paper settles. */
export function sayLeaving(plan: Plan, rules: LeavingRules, years: number | null, lang: SummaryLang): { readonly text: string; readonly quotes: readonly string[] } | null {
  const t = planText[lang];
  const one = (after: number) => {
    const left = leaveAfter(plan, rules, after);
    if (!left) return null;
    const { paid, back, percent, quotes } = left;
    const text = back === 0 ? t.leaveNothing(after, rupees(paid), rules.least) : t.leaveBack(after, rupees(paid), rupees(back), percent, rules.isLeast);
    return { text, quotes, loss: back > 0 ? rupees(paid - back) : null };
  };
  if (years !== null) {
    const found = one(years);
    return found && { text: say(found.text, found.loss && t.leaveLoss(found.loss), t.leaveAsk), quotes: found.quotes };
  }
  const settled = Array.from({ length: plan.sums.pays.years }, (_, i) => i + 1).filter((year) => year >= rules.least && leaveAfter(plan, rules, year));
  const shown = [...new Set([settled[0], settled.at(-1)])].flatMap((year) => (year ? (one(year) ?? []) : []));
  if (shown.length === 0) return null;
  return { text: say(rules.least > 1 && t.leaveLeast(rules.least), ...shown.map(({ text }) => text), t.leaveAsk), quotes: [...new Set([rules.quote, ...shown.flatMap(({ quotes }) => quotes)])] };
}

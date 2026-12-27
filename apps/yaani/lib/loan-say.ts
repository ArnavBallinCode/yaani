// Puts what loan-plan.ts worked out into short sentences. Without the day of the first instalment, it counts in months and asks for the day.
import { addMonths, dayText, type Day } from "./day";
import { dueBy, standingAfter, type LoanPlan } from "./loan-plan";
import { loanPlanText } from "./loan-plan-text";
import { money } from "./own-offer";
import { isPast, on, wait, type When } from "./plan-say";
import type { SummaryLang } from "./summary-view";

const rupees = (paise: number) => money(paise / 100);
const say = (...sentences: readonly (string | null | undefined | false)[]) => sentences.filter(Boolean).join(" ");

export const sayEach = ({ each, months, isFloating }: LoanPlan, lang: SummaryLang): string =>
  say(loanPlanText[lang].each(rupees(each), months), isFloating && loanPlanText[lang].floating);
export const sayTotal = ({ each, months, total, isFloating }: LoanPlan, lang: SummaryLang): string =>
  say(loanPlanText[lang].each(rupees(each), months), months > 1 && loanPlanText[lang].total(rupees(total)), isFloating && loanPlanText[lang].floating);

/** Null where code did not find the amount. The paper may still say it in other words. */
export function sayReaches({ borrowed, received }: LoanPlan, lang: SummaryLang): string | null {
  if (received === null) return null;
  const cut = borrowed === null ? 0 : borrowed - received;
  return loanPlanText[lang].reaches(rupees(received), borrowed === null ? null : rupees(borrowed), cut > 0 ? rupees(cut) : null);
}
export function sayCost({ total, borrowed, received, cost, rate, isFloating }: LoanPlan, lang: SummaryLang): string {
  const t = loanPlanText[lang];
  if (received === null) return say(t.costOnLoan(rupees(total), rupees(borrowed!), rupees(cost)), isFloating && t.floating);
  return say(t.cost(rupees(total), rupees(received), rupees(cost)), rate !== null && t.rate(rate, borrowed !== null && borrowed > received), isFloating && t.floating);
}
/** Everything that the money comes to. */
export const sayLoan = (plan: LoanPlan, lang: SummaryLang): string => say(sayEach({ ...plan, isFloating: false }, lang), sayCost(plan, lang));

export function lastOne({ months }: LoanPlan, { start, today }: When, lang: SummaryLang): string | null {
  const t = loanPlanText[lang];
  if (months === 1) return null;
  if (!start) return t.last(months - 1);
  const day = addMonths(start, months - 1);
  return isPast(day, today) ? t.lastWas(on(day, lang)) : say(t.lastOn(on(day, lang)), wait(day, today, lang));
}
export const sayEnds = (plan: LoanPlan, when: When, lang: SummaryLang): string =>
  say(loanPlanText[lang].each(rupees(plan.each), plan.months), lastOne(plan, when, lang), !when.start && loanPlanText[lang].askFirst);

function rest(plan: LoanPlan, done: number, told: string, lang: SummaryLang): string {
  const t = loanPlanText[lang];
  const { left, owed } = standingAfter(plan, done);
  return say(left === 0 ? t.done(plan.months, rupees(plan.total)) : `${told} ${t.left(left, rupees(owed))}`, t.onTime, plan.isFloating && t.floating);
}
export function sayAfter(plan: LoanPlan, instalments: number, lang: SummaryLang): string {
  const { done, paid } = standingAfter(plan, instalments);
  return rest(plan, done, loanPlanText[lang].after(done, rupees(paid)), lang);
}
/** The same for a day of the calendar, or for today. */
export function sayUpTo(plan: LoanPlan, first: Day, day: Day, today: Day, lang: SummaryLang): string {
  const t = loanPlanText[lang];
  const named = day === today ? null : dayText(day, lang);
  const { done, paid } = standingAfter(plan, dueBy(plan, first, day));
  if (done === 0) return t.noneBy(named);
  return rest(plan, done, named ? t.byDay(named, done, rupees(paid)) : t.byToday(done, rupees(paid)), lang);
}
/** Without the first date nothing can be counted up to a day, so it gives the whole and asks for the date. */
export const askFirst = (plan: LoanPlan, lang: SummaryLang): string => say(sayTotal(plan, lang), loanPlanText[lang].askFirstSum);
/** Every date at once, for somebody who has just said when the first one is. */
export const sayAllDates = (plan: LoanPlan, { start, today }: When & { readonly start: Day }, lang: SummaryLang): string =>
  say(loanPlanText[lang].began(dayText(start, lang)), lastOne(plan, { start, today }, lang), start <= today.slice(0, start.length) && sayUpTo(plan, start, today, today, lang));

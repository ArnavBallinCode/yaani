// What a policy's bonus could add to the fixed money. The paper gives the rule, such as "a percentage of the Sum Assured on Maturity", and
// seldom the rate, because the company sets that every year. Code finds the rule and does the sum. It never guesses a rate.
import { readAmounts } from "@yaani/core";
import { bonusText } from "./bonus-text";
import { money } from "./own-offer";
import { growth, policyPlan, type Plan } from "./policy-plan";
import { row, RUPEES } from "./policy-sums";
import type { SummaryLang } from "./summary-view";

export interface Bonus {
  /** What the rate is a part of, in paise. Null where the paper leaves a doubt, and then no amount is given. */
  readonly base: number | null;
  /** When the policy's money moves. The bonus is added every year until it ends. */
  readonly plan: Plan | null;
  /** The yearly rate in percent, if the paper gives one. */
  readonly rate: number | null;
  /** Whether the paper itself says that the rate is not guaranteed. */
  readonly isUnsure: boolean;
  readonly quotes: readonly string[];
}

/** A yearly bonus above this is not one. It is more likely another number, such as "100% of premiums". */
const MAX_RATE = 15;
const isRate = (value: number) => value > 0 && value <= MAX_RATE;
const only = <T>(all: readonly T[]): T | null => (new Set(all).size === 1 ? all[0]! : null);
const tidy = (text: string) => text.replace(/[|*•]+/g, " ").replace(/\s+/g, " ").trim();

const HAS_BONUS = /\b(?:reversionary|terminal|interim|simple|compound(?:ed)?)\s+bonus|\bdeclar\w*\b[^.•]{0,80}\bbonus|\bbonus(?:es)?\b[^.•]{0,80}\b(?:declar|guarante)|\bbonus\s+rate/i;
const NO_BONUS = /\bnon[- ]?participating\b|\bno\s+bonus(?:es)?\b/i;
const COMPOUND = /\bcompound(?:ed|ing)?\b[^.•]{0,60}\bbonus|\bbonus(?:es)?\b[^.•]{0,120}\bcompound/i;
/** A dot inside "4.5" does not end a sentence. A scan breaks one over several lines. */
const REST = String.raw`(?:[^.•|]|\.(?=\d))`;
const RULE = new RegExp(String.raw`(?:(?<=[.•|]\s*|^)|(?<=\n))[^.•|\n]*\bbonus\b${REST}{0,200}?\bpercent\w*\s+of\s+(?:the\s+)?((?:basic\s+|base\s+)?sum\s+assured(?:\s+on\s+(?:maturity|death))?|(?:guaranteed\s+)?maturity\s+amount)\b${REST}*\.?`, "gi");
const UNSURE = /[^.•|\n]*(?:\bno[t]?\b[^.•|]{0,160}\bguarant[^.•|]{0,160}\bbonus|\bbonus[^.•|]{0,120}\bnot\s+(?:be\s+)?guarant|\bno\s+guarant[^.•|]{0,160}\bbonus)[^.•|]*\.?/i;

const SENTENCES = /(?:[^.•|\n]|\.(?=\d))+/g;
/** Percentages that stand near a bonus and are something else. */
const OTHER_RATE = /surrender|accrued|attached|already|assum|illustrat|scenario|interest|\bloan|return|\bGSV\b/i;
/** One yearly rate for the bonus, or null. */
function printedRate(paper: string): { readonly rate: number; readonly quote: string } | null {
  const found = (paper.match(SENTENCES) ?? []).filter((each) => /\bbonus/i.test(each) && !OTHER_RATE.test(each))
    .flatMap((quote) => [...quote.matchAll(/(\d{1,3}(?:\.\d+)?)\s?%/g)].map((match) => ({ rate: Number(match[1]), quote: tidy(quote) })));
  const rate = only(found.map((each) => each.rate));
  return rate !== null && isRate(rate) ? found[0]! : null;
}

export function bonusOf(paper: string): Bonus | null {
  if (!HAS_BONUS.test(paper) || NO_BONUS.test(paper)) return null;
  const rules = [...paper.matchAll(RULE)];
  const name = COMPOUND.test(paper) ? null : only(rules.map((match) => match[1]!.toLowerCase().replace(/\s+/g, " ")));
  const base = name && row(paper, name.replace(/ /g, String.raw`[ \t]+`), RUPEES);
  const plan = policyPlan(paper);
  const [printed, unsure] = [printedRate(paper), UNSURE.exec(paper)];
  const isKnown = Boolean(base) && plan !== null;
  const said = unsure ?? /[^.•|\n]*\bbonus[^.•|]*\.?/i.exec(paper)!;
  return {
    base: isKnown ? Math.round(Number((base as { value: string }).value) * 100) : null,
    plan, rate: printed?.rate ?? null, isUnsure: unsure !== null,
    quotes: [...new Set([...(isKnown ? [tidy(rules[0]![0]), (base as { quote: string }).quote] : []), ...(printed ? [printed.quote] : []), ...(unsure || !isKnown ? [tidy(said[0])] : [])])],
  };
}

const IS_BONUS = /bonus|बोनस/iu;
const NOT_BONUS = /interest|\bFD\b|fixed deposit|returns?\b|ब्याज|व्याज|एफ़?डी/iu;
/** "With a bonus of 4.5%, what return do I get?" The rate stands beside the word, so it is the bonus's whatever else is said. */
const IS_ITS_RATE = /\bbonus(?:\s+rate)?\s+(?:(?:is|of|at)\s+)?\d{1,2}(?:\.\d+)?\s?%(?!\s*(?:interest|returns?\b))|\d\s?%\s*(?:का\s+)?बोनस/iu;
/** "4.5 percent", said on its own to somebody who has just asked for the rate. */
const BARE_WORDS = 3;
/** The yearly bonus rate that somebody says they were told. Null unless there is exactly one. */
export function bonusRateIn(words: string, lang: SummaryLang): number | null {
  const parts = words.split(/[।?!\n]|\.(?!\d)/u).filter((part) => part.trim());
  const isBare = parts.length === 1 && words.trim().split(/\s+/).length <= BARE_WORDS;
  const rates = parts.filter((part) => IS_ITS_RATE.test(part) || ((IS_BONUS.test(part) || isBare) && !NOT_BONUS.test(part))).flatMap((part) => {
    const counted = readAmounts(part, lang).filter(({ unit, unreadable }) => unit === "percent" && !unreadable).map(({ value }) => value);
    return [...counted, ...[...part.matchAll(/(\d{1,3}(?:\.\d+)?)\s?%/g)].map((match) => Number(match[1]))];
  });
  const rate = only(rates);
  // "4% or 5%" gives two, even where only one has its sign.
  return rate !== null && isRate(rate) && !/\d\s*%?\s*(?:-|–|\bor\b|\bto\b|या|से|ते|किंवा)\s*\d/iu.test(words) ? rate : null;
}

/** The bonus rate in everything that somebody was told. A percentage counts only in the sentence about the bonus. */
export const bonusRateTold = (told: string, lang: SummaryLang): number | null => (IS_BONUS.test(told) ? bonusRateIn(told, lang) : null);

/** What the bonus comes to at one rate, that with the fixed money, both in paise, and the yearly growth of it all. The same part is added every year. */
export function withBonus({ base, plan }: Bonus, rate: number): { readonly bonus: number; readonly total: number; readonly grows: number | null } | null {
  if (base === null || plan === null) return null;
  const bonus = Math.round((base * rate * plan.term) / 100);
  const total = bonus + plan.sums.gets.total;
  return Number.isSafeInteger(total) ? { bonus, total, grows: growth(plan, bonus) } : null;
}

/** The paper's lines behind what `sayBonus` says. With a rate, it also counts what is fixed, what is paid and when. */
export function bonusLines({ quotes, plan, rate }: Bonus, told: number | null): readonly string[] {
  if (!plan || (rate ?? told) === null) return quotes;
  return [...new Set([...quotes, ...plan.sums.gets.quotes, ...plan.sums.pays.quotes, ...plan.quotes])];
}

/** About the bonus, beside the fixed money and never mixed with it. */
export function sayBonus(bonus: Bonus, told: number | null, lang: SummaryLang): string {
  const t = bonusText[lang];
  const { base, plan } = bonus;
  if (base === null || plan === null) return [t.can, bonus.rate === null && t.unknown, t.inWriting].filter(Boolean).join(" ");
  const rupees = (paise: number) => money(paise / 100);
  // What the paper says counts before what somebody was told.
  const rate = bonus.rate ?? told;
  const sum = rate === null ? null : withBonus(bonus, rate);
  if (rate === null || !sum) return [t.can, t.unknown, t.rule(rupees(base), plan.term), t.askRate].join(" ");
  return [
    t.adds(rate, plan.term, rupees(sum.bonus)), t.inAll(rupees(sum.total), rupees(plan.sums.gets.total)), sum.grows && t.grows(sum.grows), bonus.isUnsure ? t.unsure : t.isItSure,
  ].filter(Boolean).join(" ");
}

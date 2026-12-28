// When a policy's money goes in and comes out, and where that leaves somebody after any number of years. Code works all of it out from the
// paper's own words. Where the paper leaves a doubt there is no answer here, because a wrong date or amount is worse than none.
import { addYears, dayIn, type Day } from "./day";
import { payoutPeriod, policySums, row, YEARS, type PolicySums } from "./policy-sums";

export interface Plan {
  readonly sums: PolicySums;
  /** How many years the policy lasts. */
  readonly term: number;
  /** How many years after the start the first money comes. */
  readonly first: number;
  /** False where the paper gives the year and not the day. The first money then comes some time in the year before `first`. */
  readonly isExact: boolean;
  /** The day that it starts, if the paper gives one. */
  readonly start: Day | null;
  /** The paper's words about when. */
  readonly quotes: readonly string[];
}

const tidy = (text: string) => text.replace(/[|*•]+/g, " ").replace(/\s+/g, " ").trim();

/** The line that says at which end of the year the yearly money is paid. */
function paidAt(paper: string, when: string): string | null {
  const ending = String.raw`payable\s+(?:at|on)\s+the\s+${when}\s+of\s+(?:the|each|every)\s+(?:policy\s+)?year\b[^.\n•]*\.?`;
  for (const { index, 0: end } of paper.matchAll(new RegExp(ending, "gi"))) {
    // A sentence can begin on the line above. Further up there are other rows of the schedule.
    const before = /[^.•]{0,160}$/.exec(paper.slice(0, index))![0].split("\n").slice(-2).join("\n");
    const named = [...before.matchAll(/survival\s+benefit|payout/gi)].at(-1);
    if (named) return before.slice(before.lastIndexOf("\n", named.index) + 1) + end;
  }
  return null;
}

/** "Policy Term 24 Years", or a sentence that says when it matures. */
function lasting(paper: string): { readonly years: number; readonly quote: string } | null {
  const own = row(paper, "Policy Term", YEARS);
  if (own) return { years: Number(own.value), quote: own.quote };
  const said = [...paper.matchAll(/[^.\n•]*\bmatures?\s+(?:at|on)\s+the\s+end\s+of\s+(\d{1,2})\s+years?\b[^.\n•]*\.?/gi)];
  return said.length === 1 && !/\bPolicy Term\b[ \t|:]*\d/i.test(paper) ? { years: Number(said[0]![1]), quote: tidy(said[0]![0]) } : null;
}

const STARTS = String.raw`(?:(?:Policy|Risk)[ \t]+(?:Commencement|Start)[ \t]+Date|Date[ \t]+of[ \t]+(?:Risk[ \t]+)?Commencement(?:[ \t]+of[ \t]+(?:the[ \t]+)?(?:Policy|Risk))?|(?:Commencement|Start)[ \t]+Date)`;
/** The full dates that the paper gives beside a label. */
export const datesBeside = (paper: string, label: string): Day[] => [...new Set(
  [...paper.matchAll(new RegExp(String.raw`^[ \t|*•]*${label}\b[ \t|:-]*(?:\r?\n[ \t|:-]*)?([^\n|]{4,40})`, "gim"))].flatMap((match) => dayIn(match[1]!, "en") ?? []).filter((day) => day.length === 10),
)];
const DAY_MS = 86_400_000;
function startOf(paper: string, term: number): Day | null {
  const [starts, ends] = [datesBeside(paper, STARTS), datesBeside(paper, String.raw`(?:Date[ \t]+of[ \t]+Maturity|Maturity[ \t]+Date)`)];
  const [start] = starts;
  if (!start || starts.length > 1) return null;
  // Some companies count the last day as the one before.
  return ends.every((end) => Math.abs(Date.parse(end) - Date.parse(addYears(start, term))) <= DAY_MS) ? start : null;
}

export function policyPlan(paper: string): Plan | null {
  const sums = policySums(paper);
  const lasts = lasting(paper);
  if (!sums || !lasts || sums.pays.years > lasts.years) return null;
  const { years: term, quote } = lasts;
  const base = { sums, term, start: startOf(paper, term) };
  const { pays, gets } = sums;
  if (gets.years === null) return { ...base, first: term, isExact: true, quotes: [quote, ...gets.quotes] };
  const period = payoutPeriod(paper);
  if (!period) return null;
  // The years before the first one with money in it.
  const wait = term - gets.years;
  if (wait < 1 || !(/\blast\b/i.test(period.quote) || pays.years === wait)) return null;
  const [atEnd, atStart] = [paidAt(paper, "end"), paidAt(paper, "(?:beginning|start)")];
  const isExact = Boolean(atEnd) !== Boolean(atStart);
  const said = isExact ? (atEnd ?? atStart!) : null;
  return { ...base, first: isExact && atStart ? wait : wait + 1, isExact, quotes: [quote, period.quote, ...(said ? [tidy(said)] : [])] };
}

/** What has gone in and come back after some full years. In paise. */
export function standing({ sums: { pays, gets }, first }: Plan, years: number): { readonly paid: number; readonly got: number } {
  const receipts = Math.min(gets.years ?? 1, Math.max(0, years - first + 1));
  return { paid: Math.min(years, pays.years) * pays.each, got: receipts * gets.each };
}

/** How many years after the start everything that was paid is back. Null if it never is. */
export function recoveredAfter({ sums: { pays, gets }, first }: Plan): number | null {
  const receipts = Math.ceil(pays.total / gets.each);
  return receipts <= (gets.years ?? 1) ? first + receipts - 1 : null;
}

const TRIES = 50;
/**
 * The yearly growth, in percent, that turns the payments into the money that comes back. A bonus, in paise, counts as paid at the end,
 * when a policy settles its bonuses. Null if less comes back than goes in.
 */
export function growth({ sums: { pays, gets }, first, term }: Plan, bonus = 0): number | null {
  if (gets.total + bonus <= pays.total) return null;
  /** What some yearly amounts are worth on the first day, at one rate. */
  const worth = (each: number, times: number, from: number, rate: number) => Array.from({ length: times }, (_, i) => each / (1 + rate) ** (from + i)).reduce((sum, next) => sum + next, 0);
  const rate = Array.from({ length: TRIES }).reduce<{ low: number; high: number }>(({ low, high }) => {
    const middle = (low + high) / 2;
    return worth(gets.each, gets.years ?? 1, first, middle) + worth(bonus, 1, term, middle) > worth(pays.each, pays.years, 0, middle) ? { low: middle, high } : { low, high: middle };
  }, { low: 0, high: 1 }).low;
  return Math.round(rate * 1000) / 10;
}

/** What the paper gives back to somebody who leaves early, as a part of what they have paid. */
export interface LeavingRules {
  /** Nothing comes back before this many yearly payments. */
  readonly least: number;
  /** The paper's words for that. */
  readonly quote: string;
  /** The part, in percent, for each policy year that the paper gives. */
  readonly shares: Readonly<Record<number, { readonly percent: number; readonly quotes: readonly string[] }>>;
  /** Whether the paper calls it a guaranteed amount, so that more may come. */
  readonly isLeast: boolean;
}
export const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const ORDINALS = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
const COUNT = `(\\d{1,2}|${NUMBERS.join("|")})`;
export const numberOf = (word: string, words: readonly string[]) => Number.parseInt(word, 10) || words.indexOf(word.toLowerCase()) + 1;

const LEAST = [
  String.raw`\bfirst\s+${COUNT}\s+(?:full\s+)?(?:policy\s+)?years?['’]?\s+premiums?\b`,
  String.raw`\bat\s+least\s+${COUNT}\s+(?:full\s+)?(?:consecutive\s+)?years?['’]?\s+premiums?\b`,
  String.raw`\bpremiums?\s+(?:(?:is|are|has|have|not|been)\s+)*paid\s+for\s+(?:at\s+least\s+)?(?:the\s+)?(?:first\s+)?${COUNT}\s+(?:full\s+)?(?:consecutive\s+)?(?:policy\s+)?years?\b`,
].map((rule) => new RegExp(rule, "gi"));
/** A point in a list means little without the line that opens the list. */
function lineAt(paper: string, index: number): string {
  const begins = paper.lastIndexOf("\n", index) + 1;
  const own = paper.slice(begins, `${paper}\n`.indexOf("\n", index));
  const above = paper.slice(0, Math.max(0, begins - 1)).split("\n").at(-1)!;
  return tidy(/:\s*$/.test(above) ? `${above} ${own}` : own);
}
/** How many yearly payments it takes before anything is due. Null if the paper does not say, or says two things. */
export function leastYears(paper: string): { readonly least: number; readonly quote: string } | null {
  const found = LEAST.flatMap((rule) => [...paper.matchAll(rule)])
    .filter(({ index, 0: { length } }) => /surrender|\blapse|no (?:money|benefit)/i.test(paper.slice(Math.max(0, index - 250), index + length + 120)))
    .map((match) => ({ least: numberOf(match[1]!, NUMBERS), quote: lineAt(paper, match.index) }));
  return new Set(found.map(({ least }) => least)).size === 1 ? found[0]! : null;
}

// A lapse rule or a nearby surrender table alone cannot establish when a value is acquired.
// Read only an explicit, unconditional requirement and keep the exact line for the person.
const EARNS = /^(?:the |this )?policy (?:will acquire|acquires|shall acquire) (?:a )?(?:guaranteed )?surrender value (?:after|once) (?:the )?first (?:\d{1,2}|\w+) (?:full )?years?['’]? premiums? (?:are|have been) paid\.?$/i;
export function surrenderCondition(paper: string) {
  const rule = leastYears(paper);
  return rule && rule.least > 0 && EARNS.test(rule.quote) ? rule : null;
}

const HEADING = /[^\n]*(?:surrender\s+value|\bGSV\b|\bSSV\b)[^\n]{0,80}(?:percentage|%)\s+of\s+(?:the\s+|all\s+)?(?:total\s+|cumulative\s+)?premiums?\b[^\n]*/i;
const PERCENT = /\d{1,3}(?:\.\d+)?(?=[ \t]?%)/g;
type Share = readonly [year: number, percents: readonly number[], row: string];
/** Where a table has no lines between its rows, a scan gives all the years first and then each column. */
function columnsOf(table: string): { readonly index: number; readonly shares: Share[] } | null {
  const run = /(?<=^|\s)((?:\d{1,2}[\s|]+){2,})((?:\d{1,3}(?:\.\d+)?[ \t]?%[\s|]*)+)/.exec(table);
  if (!run) return null;
  const numbers = run[1]!.match(/\d+/g)!.map(Number);
  // A number from the heading, such as an age, can stand just before the years.
  const years = numbers.slice(numbers.findLastIndex((year, i) => i === 0 || year !== numbers[i - 1]! + 1));
  const cells = run[2]!.match(PERCENT)!.map(Number);
  if (years.length < 2 || cells.length % years.length > 0) return null;
  const shares = years.map((year, i): Share => {
    const percents = cells.filter((_, at) => at % years.length === i);
    return [year, percents, `${year} ${percents.map((percent) => `${percent}%`).join(" ")}`];
  });
  return { index: run.index, shares };
}
/** Rows such as "5 40% 35%". */
function rowsOf(table: string): Share[] {
  const rows = [...table.matchAll(/^[ \t|]*(\d{1,2})[ \t|]+((?:\d{1,3}(?:\.\d+)?[ \t]?%[ \t|]*)+)$/gm)];
  const columns = columnsOf(table);
  if (columns && columns.index < (rows[0]?.index ?? Infinity)) return columns.shares;
  return rows.map(([all, year, cells]) => [Number(year), cells!.match(PERCENT)!.map(Number), tidy(all)]);
}
function sharesInTable(paper: string): LeavingRules["shares"] {
  const heading = HEADING.exec(paper);
  if (!heading) return {};
  const rows = rowsOf(paper.slice(heading.index + heading[0].length));
  // The years follow each other. Where they begin again, it is another table, such as the one for bonuses.
  const own = rows.slice(0, rows.findIndex(([year], i) => i > 0 && year !== rows[i - 1]![0] + 1) >>> 0);
  return Object.fromEntries(own.map(([year, percents, quote]) => [year, { percent: Math.min(...percents), quotes: [tidy(heading[0]), quote] }]));
}

const IN_A_SENTENCE = new RegExp(
  String.raw`[^.\n•]*\b(?:in|during|after)\s+(?:the\s+)?(\d{1,2}(?=st|nd|rd|th)|${ORDINALS.join("|")})(?:st|nd|rd|th)?\s+(?:policy\s+)?year\b[^.\n•]*?(\d{1,3}(?:\.\d+)?)\s?%\s+of\s+(?:the\s+|all\s+)*(?:total\s+)?premiums?\s+paid\b[^.\n•]*\.?`, "gi");
const LESS = /exclud|except|other than|\bless\b|\bminus\b|deduct/i;
const sharesInSentences = (paper: string): LeavingRules["shares"] => Object.fromEntries(
  [...paper.matchAll(IN_A_SENTENCE)].filter(([all]) => /surrender/i.test(all) && !LESS.test(all)).map(([all, year, percent]) => [numberOf(year!, ORDINALS), { percent: Number(percent), quotes: [tidy(all)] }]),
);

export function leavingRules(paper: string): LeavingRules | null {
  const least = leastYears(paper);
  const shares = { ...sharesInTable(paper), ...sharesInSentences(paper) };
  if (!least || Object.keys(shares).length === 0) return null;
  return { ...least, shares, isLeast: Object.values(shares).some(({ quotes }) => /guaranteed|minimum|\bGSV\b/i.test(quotes.join(" "))) };
}

export interface Leaving {
  readonly percent: number;
  readonly paid: number;
  readonly back: number;
  readonly quotes: readonly string[];
}
/** What somebody has paid and gets back if they leave after some full years. Null where the paper does not settle it. */
export function leaveAfter(plan: Plan, { least, quote, shares }: LeavingRules, years: number): Leaving | null {
  // Later on, the money that has already come back is taken off.
  if (years < 1 || years > plan.sums.pays.years || years >= plan.first) return null;
  const { paid } = standing(plan, years);
  if (years < least) return { percent: 0, paid, back: 0, quotes: [quote] };
  const share = shares[years];
  return share ? { percent: share.percent, paid, back: Math.round((paid * share.percent) / 100), quotes: share.quotes } : null;
}

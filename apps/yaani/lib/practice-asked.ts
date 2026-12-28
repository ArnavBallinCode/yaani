// What somebody asked on a practice call. Our word lists read every line, and so does Sarvam Prism when it can be reached.
// A wrong "yes" would hide a cost, so a question that an agent could dodge is only near, and the page says so.
import type { Mood } from "./practice-agent-text";
import * as say from "./practice-words";

/** What an offer may hide. */
export type Hidden = "fee" | "received" | "total" | "missed" | "returned" | "price" | "premium" | "choice";
/** Everything the page can tell apart in a line. */
export type Topic = Hidden | "instalment" | "months" | "interest" | "pay" | "cost" | "size" | "earn" | "catch" | "safe" | "insurance";

/** The one thing that a line mostly does. */
export type Does = Topic | Mood | "yes" | "worried" | "chat";
/** What Sarvam Prism makes of a line. A cost that it can't be sure of either way is left out. */
export interface Reading {
  readonly asks: Partial<Readonly<Record<Hidden, "yes" | "close" | "no">>>;
  /** Null when nothing stands out. */
  readonly does: Does | null;
}
/** By line, so that a line typed twice is read once. */
export type Readings = ReadonlyMap<string, Reading>;
const NONE: Readings = new Map();

/** What counts as asking about one hidden cost. */
export interface Rule {
  /** Any of these does. */
  readonly asked: readonly Topic[];
  /** So do all of these together, even if they come one at a time. */
  readonly parts?: readonly Topic[];
  /** These come near it. */
  readonly near: readonly Topic[];
}
export const RULES: Readonly<Record<Hidden, Rule>> = {
  fee: { asked: ["fee"], near: ["earn", "catch"] },
  received: { asked: ["received"], near: ["size"] },
  total: { asked: ["total"], near: ["instalment", "months", "interest", "pay", "cost"] },
  missed: { asked: ["missed"], near: ["safe"] },
  returned: { asked: ["returned"], near: [] },
  price: { asked: ["price", "cost"], near: [] },
  premium: { asked: ["premium", "fee", "cost"], near: ["earn", "catch"] },
  choice: { asked: ["choice"], near: ["insurance"] },
};

/** With a monthly loan, the instalment and the number of months give the total. */
export const MONTHLY: Rule = { ...RULES.total, parts: ["instalment", "months"] };
/** With a loan paid back all at once, "how much do I pay?" can only mean the total. */
export const ONCE: Rule = { ...RULES.total, asked: ["total", "pay"] };
/** A phone's fee comes on top of its instalments. What it costs is another question, about the price. */
export const PHONE: Rule = { ...RULES.total, parts: ["instalment", "months", "fee"], near: RULES.total.near.filter((topic) => topic !== "cost") };

/** The person's own lines: the ones that asked, or when none did, the ones that came near. */
export interface Heard { readonly asked: readonly string[]; readonly near: readonly string[] }

const BREAKS = /(?<=[.?!।;])\s+|,\s+|(?<!कुछ|कोई|kuch|koi)\s(?:and|aur|और|आणि|but|lekin|लेकिन|पण)\s/;
/** Many people leave out the question mark. */
const OPENS = /^(?:(?:so|and|but|ok|okay|hey|wait|sir|please) )?(?!do it\b)(?:will|do|does|did|is|are|am|can|could|would|should) (?:i|you|we|they|it|this|that|there|the|my|any|insurance)\b/;
export const asks = (text: string): boolean => text.includes("?") || say.QUESTION.test(text) || OPENS.test(text);
/** "Processing fee" is a question. "The school fees are due this week" isn't. */
const WORDS_IN_A_NAME = 4;
const isWaved = (text: string) => say.DONT_CARE.test(text) || say.FINE_WITH_ME.test(text) && !asks(text);

/** The separate questions in a line. Words that ask nothing by themselves stay with the question beside them. */
function questionsIn(line: string): string[] {
  return say.plain(line).split(BREAKS).reduce<string[]>((all, next) => {
    const last = all.at(-1);
    return last !== undefined && !isWaved(last) && !(asks(last) && asks(next)) ? [...all.slice(0, -1), `${last} ${next}`] : [...all, next];
  }, []).filter((question) => !isWaved(question));
}

/** What a question says, before deciding what it asks. */
function ideasIn(text: string) {
  const has = (...ideas: readonly RegExp[]) => ideas.some((idea) => idea.test(text));
  const isMissed = has(say.MISSED) || has(say.GOLD) && has(say.WHAT_HAPPENS);
  const repays = has(say.REPAY);
  const pays = repays || has(say.PAY);
  return {
    has, isMissed, repays, pays,
    isQuestion: asks(text),
    howMuch: has(say.HOW_MUCH) || has(say.WHAT_COMES) && has(say.ACCOUNT),
    isMonthly: has(say.MONTHLY, say.INSTALMENT) && !has(say.CASH),
    isSize: has(say.LOAN_SIZE) && !has(say.ACCOUNT, say.IN_HAND),
    /** Money coming to the person, not papers, a bill or the agent's own share. */
    gets: has(say.GET) && !pays && !has(say.PAPERS, say.BILL, say.YOU_EARN),
    inAll: has(say.ALTOGETHER) && !has(say.TOTAL_FEE, say.TOTAL_EACH_MONTH),
  };
}
type Ideas = ReturnType<typeof ideasIn>;

function isFee(text: string, { has, isQuestion, howMuch, isMonthly, inAll, pays, repays }: Ideas): boolean {
  if (has(say.YOU_EARN) || howMuch && has(say.AFTER_CUT)) return false;
  const isNamed = say.FEE.test(text.replace(new RegExp(say.NOT_THIS_FEE, "g"), ""));
  if (isNamed && (isQuestion || text.split(" ").length <= WORDS_IN_A_NAME) || has(say.FREE)) return true;
  if (isMonthly) return false;
  // "How much will you take if I pay at once?" is about the price, and so is "Will it be less?"
  if (has(say.CASH) && has(say.WILL_YOU_TAKE, say.LESS)) return false;
  if (has(say.CUT) && !has(say.CUT_THE_CALL, say.CUT_IT_OUT)) return true;
  if (has(say.COST) && !inAll && has(say.ANY, say.ASIDE, say.HIDDEN)) return true;
  if (has(say.GIVE_PAPERS)) return false;
  const isFirst = has(say.FIRST) && !has(say.TELL_FIRST) && isQuestion && !repays && !inAll;
  return (pays || has(say.TAKES)) && (has(say.ANY, say.ASIDE) && !howMuch || isFirst);
}

function isReceived(text: string, { has, isQuestion, howMuch, isMonthly, isSize, gets, pays }: Ideas): boolean {
  if (isMonthly || isSize || has(say.YOU_EARN)) return false;
  if (has(say.IN_HAND) || howMuch && has(say.ACCOUNT) && !pays) return true;
  return gets && (howMuch || has(say.FULL) || has(say.LESS) && !has(say.CUT) || /\d[\d,]{2,}/.test(text) && isQuestion);
}

function isTotal({ has, isQuestion, howMuch, isMonthly, isSize, gets, inAll, pays, repays }: Ideas): boolean {
  if (!howMuch && has(say.HOW_LONG, say.WHAT_HAPPENS) || has(say.PRICE) && has(say.CASH)) return false;
  if (has(say.LOAN_COSTS) && !has(say.ANY) || has(say.WITH_INTEREST) && howMuch && !isMonthly) return true;
  if (inAll && (pays || has(say.COST, say.PRICE, say.INTEREST, say.INSTALMENT))) return true;
  if (inAll && isQuestion && !gets && !isSize && !has(say.FEE, say.PAPERS)) return true;
  if (!howMuch || !pays && !has(say.TAKES)) return false;
  if (!has(say.FEE) && (has(say.FREE_THE_GOLD) || has(say.GOLD) && has(say.BACK))) return true;
  return !isMonthly && (repays || has(say.MORE) || has(say.FULL) && !has(say.CASH));
}

function isReturned({ has, howMuch, pays, repays }: Ideas): boolean {
  if (howMuch && (pays || !has(say.WHEN))) return false;
  return has(say.GOLD) && has(say.WHEN) && has(say.GET) || has(say.BACK) && !repays && has(say.GOLD, say.WHEN, say.GET);
}

const only = (topics: Partial<Readonly<Record<Topic, boolean>>>) => (Object.keys(topics) as Topic[]).filter((topic) => topics[topic]);

function topicsOf(text: string): Topic[] {
  const ideas = ideasIn(text);
  const { has, isQuestion, howMuch, isMonthly, isMissed, isSize, gets, pays, repays } = ideas;
  const received = isReceived(text, ideas);
  const total = isTotal(ideas);
  const returned = isReturned(ideas);
  const choice = !has(say.WHY) && (has(say.COMPULSORY, say.NEED_IT) || has(say.INSURANCE) && has(say.NEED));
  // "Take the insurance off" is about refusing it, not about money being taken.
  const fee = isFee(text, ideas) && (!choice || has(say.FEE));
  const premium = !choice && !received && (has(say.INSURANCE) && (howMuch || has(say.COST, say.PRICE)) || has(say.PREMIUM) && isQuestion);
  const clear = only({
    fee, received, total, returned, choice, premium,
    missed: isMissed,
    price: has(say.CASH) && !fee || has(say.PRICE) && !total && !fee,
    instalment: isMonthly && isQuestion && !isMissed && !received && !has(say.HOW_LONG) || isMonthly && howMuch,
    months: (has(say.HOW_LONG) || has(say.WHEN) && repays) && !gets && !returned && !isMissed,
    interest: has(say.INTEREST) && !has(say.NO_INTEREST),
    size: isSize,
    earn: has(say.YOU_EARN),
    catch: has(say.CATCH, say.HIDDEN),
    safe: has(say.SAFE),
    insurance: has(say.INSURANCE) && isQuestion && !choice && !premium && !received,
  });
  // "How much do I pay?" could mean anything, so it only stands for itself when nothing clearer was said.
  return clear.length > 0 ? clear : only({ pay: howMuch && pays, cost: has(say.PRICED) || howMuch && has(say.THING) });
}

/** What a line is about. Empty for agreeing, refusing or waving a cost away. */
export const topicsIn = (line: string): Topic[] => [...new Set(questionsIn(line).flatMap(topicsOf))];

export const isAsked = ({ asked }: Rule, topics: readonly Topic[]): boolean => asked.some((topic) => topics.includes(topic));

/** Everything that a line touches: what our word lists find in it, and what Prism does. */
function touchedBy(line: string, reading?: Reading): readonly Does[] {
  if (!reading) return topicsIn(line);
  const sure = (Object.keys(reading.asks) as Hidden[]).filter((id) => reading.asks[id] === "yes");
  return [...topicsIn(line), ...sure, ...(reading.does ? [reading.does] : [])];
}

/** A hidden cost, and what counts as asking about it in this offer. */
export interface Hides { readonly id: Hidden; readonly rule: Rule }

/** Prism decides when it is sure. When it isn't, or can't be reached, our word lists do. */
export function asksFor({ id, rule }: Hides, line: string, reading?: Reading): boolean {
  const verdict = reading?.asks[id];
  return verdict === "yes" || verdict !== "no" && isAsked(rule, topicsIn(line));
}

/** What a whole call says about one cost. */
export function hear(cost: Hides, lines: readonly string[], readings: Readings = NONE): Heard {
  const { id, rule } = cost;
  const direct = lines.find((line) => asksFor(cost, line, readings.get(line)));
  if (direct !== undefined) return { asked: [direct], near: [] };
  const said = lines.map((line) => ({ line, isClose: readings.get(line)?.asks[id] === "close", topics: touchedBy(line, readings.get(line)) }));
  const parts = (rule.parts ?? []).map((part) => said.find(({ topics }) => topics.includes(part))?.line);
  if (parts.length > 0 && parts.every((line) => line !== undefined)) return { asked: [...new Set(parts)], near: [] };
  return { asked: [], near: [...new Set(said.filter(({ isClose, topics }) => isClose || rule.near.some((topic) => topics.includes(topic))).map(({ line }) => line))] };
}

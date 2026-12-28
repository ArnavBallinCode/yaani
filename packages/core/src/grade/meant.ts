// What each amount in an answer stands for, when code can't follow the words around them, as often in Hinglish.
// Code reads the amounts, Prism says what the person calls each one, and code checks that against the contract.
// Prism is never told what is true, so it can't help an answer along.
import { readAmounts, type AmountLang } from "../amounts";
import { rupees } from "../fixtures/calc";
import type { AmountQuestion, CheckVersion } from "../types";
import { courseFeeSaid, lateChargeSaid, saysItFallsShort, type RolesSaid } from "./fits";
import { readPhrases } from "./phrases";
import { isRupees, parseAnswer, type AnswerText } from "./text";

/** Prism's odds, from 0 to 1: what each named amount is, and how likely each doubt is. */
export interface Meant {
  readonly roles: Readonly<Record<string, Readonly<Record<string, number>>>>;
  readonly doubts: Readonly<Record<string, number>>;
}

/** Everything that Prism gets to see. */
export interface MeaningAsked {
  readonly question: string;
  /** The person's words, with a letter and figures for each amount: "A (₹76,400) aayega, B (₹3,600) kam padega". */
  readonly answer: string;
  readonly amounts: readonly { readonly name: string; readonly value: number; readonly asked: string }[];
  /** What an amount can be. Prism chooses one for each amount. */
  readonly roles: Readonly<Record<string, string>>;
  /** Yes or no questions about the whole answer. A likely "yes" to any of them stops a pass. */
  readonly doubts: Readonly<Record<string, string>>;
}

interface Meaning extends Pick<MeaningAsked, "question" | "roles" | "doubts"> {
  /** What the contract says each role is. A role that isn't here can't be true. */
  readonly truths: Readonly<Record<string, number>>;
  /** True amounts, so saying that one of them is wrong is a mistake. */
  readonly undeniable: readonly number[];
  /** The roles that answer the question. */
  readonly answers: (text: AnswerText) => readonly string[];
  /** The number of instalments that the answer may mention. */
  readonly counts: readonly number[];
  /** What the words beside each amount make of it, or null when code doesn't know them all. */
  readonly said: (text: AnswerText, rolesOf: (amount: string) => readonly string[]) => RolesSaid | null;
}

const NAMES = "ABCDEFGH";
/** An amount's true meanings must reach this together. */
const SURE = 0.6;
/** Prism must also find it likelier than not that the amount which answers the question, by the words beside it, is the answer. */
const LIKELY = 0.5;
/** Each doubt stops a pass from here. Set on answers that people and models had labelled: see docs/EVIDENCE.md. */
const DOUBT_LIMITS: Readonly<Record<string, number>> = { covers: 0.2, back: 0.5, once: 0.5, free: 0.5, unsure: 0.3, told: 0.7, asking: 0.5 };

const ANY_DOUBTS = {
  unsure: "Is the person guessing or not sure, for example with 'maybe', 'shayad' or 'lagta hai'?",
  told: "Is the person only passing on what someone else told them?",
  asking: "Is the person asking a question instead of giving an answer?",
};
const COURSE_FEE = {
  roles: {
    arrives: "The money they get from the loan. It comes, reaches the bank or the account, or is what is left after the fee is cut. Also when only this much comes.",
    cut: "The fee. The lender cuts, deducts, keeps or takes this much.",
    short: "The shortfall itself. They are short by exactly this much, this is the gap, or they must add, pay or arrange exactly this much from somewhere else.",
    needed: "The price of the course, or the bill to be paid. Also when the money is not enough for it.",
    loan: "The whole loan that was approved, before the fee is cut.",
    gains: "Money the person gets on top, saves, gets back, or has left over after paying for the course.",
    denied: "An amount that is not right or that will not come.",
    other: "None of these, or it is not clear.",
  },
  doubts: {
    covers: "Does the person say that the loan money is enough for the whole course fee, or that nothing is missing?",
    back: "Does the person say that the fee is given back, or that the full loan amount reaches them after all?",
    ...ANY_DOUBTS,
  },
};
const LATE_CHARGE = {
  roles: {
    total: "All the extra money to pay for all the missed instalments together. The final answer.",
    each: "The charge for only one missed instalment, one date or one time.",
    instalment: "The usual instalment, which is owed anyway.",
    gains: "Money the person gets, saves or gets back.",
    denied: "An amount that is not right.",
    other: "None of these, or it is not clear.",
  },
  doubts: {
    once: "Does the person say that the charge is taken only once, however many instalments are missed?",
    free: "Does the person say that they won't have to pay it, or that they get it back?",
    ...ANY_DOUBTS,
  },
};
const COUNT: Readonly<Record<number, string>> = { 2: "two", 3: "three" };

/** Null for a question whose amounts have no list of meanings yet. */
function meaningOf(question: AmountQuestion | CheckVersion): Meaning | null {
  const { topic, truth, acceptedAmounts } = question;
  if (topic.kind === "course_fee" && topic.asksCover) {
    const { arrives, fee: cut, needed, loan } = topic;
    const short = needed - arrives;
    const isAccepted = (value: number) => acceptedAmounts.includes(value);
    return {
      ...COURSE_FEE,
      question: `The course fee is ${rupees(needed)}. ${"kind" in question ? "Will the money from this loan cover it?" : "How much money will be missing?"}`,
      truths: { arrives, cut, short, needed, loan },
      undeniable: [arrives, cut, short],
      answers: (text) => [
        "short", ...(isAccepted(arrives) ? ["arrives"] : []),
        // "3,600 fee kategi, to kam padega"
        ...(isAccepted(cut) && saysItFallsShort(text) ? ["cut"] : []),
      ],
      counts: [1],
      said: courseFeeSaid,
    };
  }
  if (topic.kind === "late_charge" && topic.instalment !== null) {
    const { charge: each, missed, instalment } = topic;
    return {
      ...LATE_CHARGE,
      question: `Suppose you miss ${COUNT[missed] ?? missed} instalments. How much extra will you pay in charges?`,
      truths: { total: truth, each, instalment },
      undeniable: [truth, each],
      answers: () => ["total"],
      counts: [1, missed],
      said: (text, rolesOf) => lateChargeSaid(text, rolesOf, missed),
    };
  }
  return null;
}

interface Read {
  readonly meaning: Meaning;
  readonly asked: MeaningAsked;
  /** The roles that answer the question, and the names of the amounts that have one of them by the words beside them. */
  readonly answers: readonly string[];
  readonly answering: readonly string[];
}

/** Null when no reply from Prism could make the answer a pass: it asks something, takes an amount back, or doesn't hold by its words alone. */
function readMeaning(question: AmountQuestion | CheckVersion, original: string, lang: AmountLang): Read | null {
  const meaning = lang === "mr" ? null : meaningOf(question);
  if (!meaning) return null;
  const text = parseAnswer(original, lang);
  const phrases = readPhrases(text);
  if (text.unreadable || text.corrected || phrases.question || phrases.dontKnow) return null;
  if (text.percents.length > 0 || text.counts.some(({ value }) => !meaning.counts.includes(value))) return null;

  const found = readAmounts(original, lang).filter(isRupees);
  const values = found.map(({ value }) => value);
  // Both readings of the numbers must agree, because the letters go into the person's own words.
  if (values.length !== text.amounts.length || values.some((value, i) => value !== text.amounts[i]!.value)) return null;
  const known = new Set(Object.values(meaning.truths));
  if (values.length > NAMES.length || !values.every((value) => known.has(value))) return null;
  if (!values.some((value) => question.acceptedAmounts.includes(value))) return null;
  const rolesOf = (amount: string) => Object.entries(meaning.truths).flatMap(([role, value]) => (value === values[Number(amount.slice(1))] ? [role] : []));
  const said = meaning.said(text, rolesOf);
  const answers = meaning.answers(text);
  const answering = values.flatMap((_, i) => (said?.[`#${i}`]?.some((role) => answers.includes(role)) ? [NAMES[i]!] : []));
  if (answering.length === 0) return null;

  const amounts = values.map((value, i) => ({
    name: NAMES[i]!, value, asked: `In their answer, what does the person say that ${NAMES[i]} (${rupees(value)}) is?`,
  }));
  return { meaning, answers, answering, asked: { question: meaning.question, answer: withNames(original, found), amounts, roles: meaning.roles, doubts: meaning.doubts } };
}

/** What to ask Prism about an answer that code can't follow, or null when it shouldn't be asked. */
export const askMeaning = (question: AmountQuestion | CheckVersion, original: string, lang: AmountLang): MeaningAsked | null =>
  readMeaning(question, original, lang)?.asked ?? null;

/** "₹3600 katega" becomes "A (₹3,600) katega". */
function withNames(original: string, amounts: readonly { readonly start: number; readonly end: number; readonly value: number }[]): string {
  const parts = amounts.map(({ start, value }, i) => {
    const before = original.slice(amounts[i - 1]?.end ?? 0, start).replace(/(?:₹|\brs\.?|\brupees?|रु\.?)\s*$/i, "");
    return `${before}${NAMES[i]} (${rupees(value)})`;
  });
  return parts.join("") + original.slice(amounts.at(-1)?.end ?? 0);
}

/** The amount that answers the question, or null if any amount has an untrue meaning or anything is in doubt. */
export function meantAmount(question: AmountQuestion | CheckVersion, original: string, lang: AmountLang, meant: Meant): number | null {
  const read = readMeaning(question, original, lang);
  if (!read) return null;
  const { meaning: { truths, undeniable }, asked, answers, answering } = read;
  // A score that never came is a doubt too.
  if (Object.keys(asked.doubts).some((name) => (meant.doubts[name] ?? 1) >= DOUBT_LIMITS[name]!)) return null;

  const oddsThat = (name: string, isOne: (role: string) => boolean) =>
    Object.entries(meant.roles[name] ?? {}).reduce((sum, [role, odds]) => (isOne(role) ? sum + odds : sum), 0);
  const isTrue = (role: string, value: number) => (role === "denied" ? !undeniable.includes(value) : truths[role] === value);
  if (!asked.amounts.every(({ name, value }) => oddsThat(name, (role) => isTrue(role, value)) >= SURE)) return null;
  const answer = asked.amounts.find(({ name, value }) =>
    answering.includes(name) && oddsThat(name, (role) => answers.includes(role) && truths[role] === value) >= LIKELY);
  return answer?.value ?? null;
}

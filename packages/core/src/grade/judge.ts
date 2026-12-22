import { isCloseTo } from "../fixtures/calc";
import type { AmountQuestion, Topic, YesNo } from "../types";
import { understand, type Statement } from "./statements";
import type { AnswerText } from "./text";

/** What one text says, once code has understood it. */
export interface Reading {
  /** Every statement is known, every role and sum is true, and they agree with each other. */
  readonly understood: boolean;
  /** The amount given as the answer, or null when there is none. */
  readonly answer: number | null;
  readonly sides: ReadonlySet<YesNo>;
  /** The reason that the question's rubric asks for is in the words. */
  readonly hasReason: boolean;
}

/** Collects what the statements claim. */
class Claims {
  /** Amounts said as the answer. */
  answers: number[] = [];
  /** True statements on the way to the answer: "500 each", "76,400 will come". */
  steps: number[] = [];
  sides = new Set<YesNo>();
  hasReason = false;
  /** Code does not trust the answer. */
  rejected = false;
  /** The result of working that the next amount must state: "500 plus 500" needs "1,000". */
  owed: number | null = null;

  reject(): void {
    this.rejected = true;
  }
  answer(value: number): void {
    this.settle(value);
    this.answers.push(value);
  }
  step(value: number): void {
    this.settle(value);
    this.steps.push(value);
  }
  private settle(value: number): void {
    if (this.owed !== null && value !== this.owed) this.reject();
    this.owed = null;
  }
}

export function readAnswer(text: AnswerText, question: AmountQuestion): Reading {
  const claims = new Claims();
  const { topic } = question;
  const parts = text.clauses.map((clause) => understand(topic.kind, clause));
  if (parts.some((part) => part === null)) return { understood: false, answer: null, sides: new Set(), hasReason: false };

  for (const statement of parts.flat() as Statement[]) {
    const amounts = statement.amounts.map((i) => text.amounts[i]!.value);
    const counts = statement.counts.map((i) => text.counts[i]!.value);
    if (statement.role === "sum") addSum(claims, topic, statement, text);
    else if (topic.kind === "course_fee") courseFee(claims, topic, question, statement, amounts);
    else if (topic.kind === "late_charge") lateCharge(claims, topic, question, statement, amounts, counts);
    else exitFee(claims, topic, question, statement, amounts, counts);
  }

  const { answers, steps } = claims;
  if (answers.length > 1 || claims.owed !== null) claims.reject();
  let answer = answers[0] ?? steps.at(-1) ?? null;
  if (topic.kind === "course_fee" && steps.length > 0) {
    // "3,600 is cut, so 76,400 comes": true things about the same money, so the amount asked for speaks for all.
    const isTrue = answer === null || [question.truth, topic.arrives, topic.fee].some((figure) => isCloseTo(answer!, figure));
    // "80,000 will come and 3,600 is cut" says two things that cannot both be true.
    if (!isTrue) claims.reject();
    else answer = [...answers, ...steps].find((said) => isCloseTo(said, question.truth)) ?? answer;
  }
  return { understood: !claims.rejected, answer, sides: claims.sides, hasReason: claims.hasReason };
}

type Of<K extends Topic["kind"]> = Extract<Topic, { kind: K }>;

function courseFee(claims: Claims, topic: Of<"course_fee">, question: AmountQuestion, { role, clause }: Statement, amounts: readonly number[]): void {
  const value = amounts[0]!;
  const isWhole = (amount: number) => amount === topic.loan || amount === topic.needed;
  switch (role) {
    case "amount":
      return claims.answer(value);
    case "short": {
      // "80,000 में से 3,600 कम", "3,600 less than 80,000"
      const wholes = amounts.length > 1 ? amounts.filter((amount) => amount === topic.needed) : [];
      const short = amounts.find((amount) => !wholes.includes(amount));
      if (short === undefined || amounts.length - wholes.length !== 1 || isCloseTo(short, topic.arrives)) return claims.reject();
      return isCloseTo(short, question.truth) ? claims.step(short) : claims.answer(short);
    }
    case "arrives":
      if (amounts.slice(1).some((amount) => !isWhole(amount))) return claims.reject();
      if (isCloseTo(value, topic.arrives)) return claims.step(value);
      // "Only 3,600 will come" is a right number with the wrong meaning.
      return [question.truth, topic.fee].some((figure) => isCloseTo(value, figure)) ? claims.reject() : claims.answer(value);
    case "cut":
      if (!isCloseTo(value, topic.fee)) return claims.reject();
      claims.hasReason = true;
      return isCloseTo(topic.fee, question.truth) ? claims.step(value) : undefined;
    case "needed":
    case "loan":
      return isWhole(value) ? undefined : claims.reject();
    case "denied":
      if (!isWhole(value)) return claims.reject();
      // "I won't get 80,000" says that less arrives. "It won't cover 80,000" only repeats the "no".
      claims.hasReason ||= /(?:get|receive|come|reach|less than|आएंगे|मिलेंगे)/.test(clause);
      return;
    case "reason":
      claims.hasReason = true;
      return;
    case "context":
      return;
    case "yes":
    case "no":
      claims.sides.add(role);
      if (amounts.length === 0) return;
      // "76,400 is not enough"
      return isCloseTo(value, topic.arrives) ? claims.step(value) : claims.reject();
    default:
      return claims.reject();
  }
}

function lateCharge(claims: Claims, topic: Of<"late_charge">, question: AmountQuestion, { role, clause }: Statement, amounts: readonly number[], counts: readonly number[]): void {
  const value = amounts[0]!;
  const total = topic.charge * topic.missed;
  const isMissed = counts.every((count) => count === topic.missed);
  /** The answers so far are the charge itself, said this many times. */
  const isCharge = (times: number) => claims.answers.length === times && claims.answers.every((said) => said === topic.charge);
  switch (role) {
    case "each":
      if (counts.some((count) => count !== (clause.endsWith("करके") ? topic.missed : 1)) || amounts.some((amount) => amount !== value)) return claims.reject();
      if (value === topic.charge) return claims.step(value);
      return isCloseTo(value, question.truth) ? claims.reject() : claims.answer(value);
    case "amount":
      if (!isMissed) {
        // "1,000 for two, so 1,500 for three"
        return counts.length === 1 && value === topic.charge * counts[0]! ? claims.step(value) : claims.reject();
      }
      // "500, 500, 1,000"
      if (isCharge(topic.missed) && value !== topic.charge) {
        claims.answers = [];
        claims.owed = total;
      }
      return claims.answer(value);
    case "denied":
      return isCloseTo(value, question.truth) ? claims.reject() : undefined;
    case "context":
      if (!isMissed) return claims.reject();
      if (counts.length === 0 || clause.startsWith("there are") || claims.answers.length === 0 || claims.steps.includes(topic.charge)) return;
      // "500, two times" is working. "1,000 and two instalments" is not.
      if (!isCharge(1)) return claims.reject();
      claims.answers = [];
      claims.owed = total;
      return;
    case "yes":
      return;
    default:
      return claims.reject();
  }
}

function exitFee(claims: Claims, topic: Of<"exit_fee">, question: AmountQuestion, { role }: Statement, amounts: readonly number[], counts: readonly number[]): void {
  const full = topic.monthlyFee * topic.monthsLeft;
  if (counts.some((count) => count !== topic.monthsLeft)) return claims.reject();
  switch (role) {
    case "amount":
      if (amounts[0] === undefined) return claims.reject();
      return claims.answer(amounts[0]);
    case "each":
      return isCloseTo(amounts[0]!, question.truth) ? claims.reject() : claims.answer(amounts[0]!);
    case "half": {
      const value = amounts.at(-1)!;
      const base = amounts.length > 1 ? amounts[0]! : (claims.answers.at(-1) ?? full);
      if (base !== full || value !== base / 2) return claims.reject();
      // The full fee was a step on the way.
      claims.answers = claims.answers.filter((said) => said !== full);
      claims.hasReason = true;
      return claims.answer(value);
    }
    case "reason":
      claims.hasReason = true;
      return;
    case "yes":
    case "no":
      claims.sides.add(role);
      return;
    case "context":
      return;
    default:
      return claims.reject();
  }
}

const figuresOf = (topic: Topic): number[] => {
  switch (topic.kind) {
    case "course_fee":
      return [topic.loan, topic.fee, topic.arrives, topic.needed];
    case "late_charge":
      return [topic.charge, topic.instalment];
    case "exit_fee":
      return [topic.monthlyFee, topic.monthlyFee * topic.monthsLeft];
  }
};

/** Recalculates working, which may use only this document's figures and the question's own count. */
function addSum(claims: Claims, topic: Topic, { clause }: Statement, text: AnswerText): void {
  const count = topic.kind === "late_charge" ? topic.missed : topic.kind === "exit_fee" ? topic.monthsLeft : null;
  const figures = figuresOf(topic);
  const values: number[] = [];
  let operator: "+" | "-" | "x" | null = null;
  let result: number | null = null;
  let isResult = false;
  let ok = true;
  for (const token of clause.split(" ")) {
    const isAmount = token.startsWith("#");
    if (isAmount || /^N\d/.test(token) || token === "half") {
      const value = token === "half" ? 0.5 : (isAmount ? text.amounts : text.counts)[Number(token.slice(1))]!.value;
      if (isResult) result = value;
      else {
        ok &&= token === "half" || (isAmount ? figures.includes(value) : value === count);
        values.push(value);
      }
      continue;
    }
    const next = /^(?:plus|and|और)$/.test(token) ? "+" : /^(?:minus|subtract|घटा.*)$/.test(token) || token === "take" ? "-" : /^(?:x|times|into|गुना|of|का)$/.test(token) ? "x" : null;
    if (next === null) isResult ||= /^(?:=|is|equals|makes?|that|है|होंगे|हो)$/.test(token);
    else if (operator !== null && operator !== next) ok = false;
    else operator = next;
  }
  if (/^(?:subtract|take)/.test(clause)) values.reverse();
  // Rupees are added to and taken from rupees, and multiplied only by counts.
  const rupees = values.filter((value) => figures.includes(value)).length;
  if (!ok || operator === null || (operator === "x" ? rupees !== 1 : rupees !== values.length)) return claims.reject();
  const total = values.reduce((sum, value) => (operator === "+" ? sum + value : operator === "-" ? sum - value : sum * value));
  if (result === null) claims.owed = total;
  else if (result !== total) claims.reject();
  else claims.answer(result);
}

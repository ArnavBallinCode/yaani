import { isCloseTo } from "../fixtures/calc";
import type { AmountQuestion, Topic, YesNo } from "../types";
import { understand, type Statement } from "./statements";
import type { AnswerText } from "./text";

/** Within 2%, or within the question's own gap for that amount. */
export function matches(question: AmountQuestion, said: number, amount: number): boolean {
  const gap = question.gaps?.find((entry) => entry.amount === amount);
  return gap ? Math.abs(said - amount) <= gap.rupees : isCloseTo(said, amount);
}

/** What one text says, once code has understood it. */
export interface Reading {
  /** Every statement is known, every role and sum is true, and they agree with each other. */
  readonly understood: boolean;
  /** The amount given as the answer, or null when there is none. */
  readonly answer: number | null;
  readonly sides: ReadonlySet<YesNo>;
  /** The reason that the question's rubric asks for is in the words. */
  readonly hasReason: boolean;
  /** "It covers it" is a mistake. A "yes" before "less money will come" may only agree with that. */
  readonly saysCovered: boolean;
}

/** Collects what the statements claim. */
class Claims {
  /** Amounts said as the answer. */
  answers: number[] = [];
  /** True statements on the way to the answer: "500 each", "76,400 will come". */
  steps: number[] = [];
  sides = new Set<YesNo>();
  hasReason = false;
  saysCovered = false;
  /** Code does not trust the answer. */
  rejected = false;
  /** The result of working that the next amount must state: "500 plus 500" needs "1,000". */
  owed: number | null = null;
  /** The months that are left were named, so "half of that" has a meaning. */
  hasRemaining = false;

  get hasContent(): boolean {
    return this.answers.length > 0 || this.steps.length > 0 || this.hasReason;
  }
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
  expectResult(value: number): void {
    // A new calculation cannot erase the result still due from the previous one.
    if (this.owed !== null) this.reject();
    this.owed = value;
  }
  private settle(value: number): void {
    if (this.owed !== null && value !== this.owed) this.reject();
    this.owed = null;
  }
}

export function readAnswer(text: AnswerText, question: AmountQuestion): Reading {
  const claims = new Claims();
  const { topic } = question;
  const parts = text.clauses.map((clause, i) => understand(topic.kind, clause, i === 0));
  if (text.corrected || parts.some((part) => part === null)) return { understood: false, answer: null, sides: new Set(), hasReason: false, saysCovered: false };

  const statements = parts.flat() as Statement[];
  statements.forEach((statement, i) => {
    // After the answer a denial takes it back. A plain "no" may still open a full one: "no, it will not cover the fee".
    const next = statements[i + 1];
    // A pause between two opening negatives still counts as a repeated "no".
    if (next && /^(?:no|नहीं) (?:no|नहीं)(?: |$)/.test(statement.clause + " " + next.clause)) return claims.reject();
    const opensNo = /^(?:no|नहीं)$/.test(statement.clause) && next?.role === "no" && !isDenial(next);
    if (claims.hasContent && isDenial(statement) && !opensNo) return claims.reject();
    const amounts = statement.amounts.map((i) => text.amounts[i]!.value);
    const counts = statement.counts.map((i) => text.counts[i]!.value);
    if (statement.role === "feeReference" || statement.role === "shortReference") {
      if (topic.kind !== "course_fee") return claims.reject();
      const expected = statement.role === "feeReference" ? topic.fee : question.truth;
      const previous = statements[i - 1]?.amounts;
      if (previous?.length !== 1 || !isCloseTo(text.amounts[previous[0]!]!.value, expected)) claims.reject();
      return;
    }
    if (statement.role === "sum") addSum(claims, topic, statement, text);
    else if (topic.kind === "course_fee") courseFee(claims, topic, question, statement, amounts);
    else if (topic.kind === "late_charge") lateCharge(claims, topic, question, statement, amounts, counts);
    else if (topic.kind === "exit_fee") exitFee(claims, topic, question, statement, amounts, counts);
    else plainAmount(claims, topic, statement, amounts);
  });

  const { answers, steps } = claims;
  if (answers.length > 1 || claims.owed !== null) claims.reject();
  // One conclusion. "1,600 short but 3,600 short" holds the right amount and takes it back.
  const isAccepted = (amount: number) => [...question.acceptedAmounts, question.truth].some((right) => matches(question, amount, right));
  if (steps.length > 0 && !answers.every(isAccepted)) claims.reject();
  const truth = [...answers, ...steps].find((said) => isCloseTo(said, question.truth));
  // "1,000 for two and 500 for one" stops before the answer.
  if (answers.length === 0 && truth === undefined && new Set(steps).size > 1) claims.reject();
  const answer = truth ?? answers[0] ?? steps[0] ?? null;
  return { understood: !claims.rejected, answer, sides: claims.sides, hasReason: claims.hasReason, saysCovered: claims.saysCovered };
}

/** "No", "not at all", "it will not": a no that names nothing the loan fails to do. */
const isDenial = ({ role, core }: Statement): boolean =>
  role === "no" && !/(?:cover|enough|sufficient|complete|paid|short|less|कम|भरेगी|भर |पूरे|काफी)/.test(core);

/** The amount that the clause takes from: "80,000 में से 3,600", "3,600 less than 80,000", "76,400 instead of 80,000". */
const WHOLE = /(?:out of|from|than|instead of) #(\d+)|#(\d+) में से/;

type Of<K extends Topic["kind"]> = Extract<Topic, { kind: K }>;

function courseFee(claims: Claims, topic: Of<"course_fee">, question: AmountQuestion, { role, clause, amounts: indexes }: Statement, said: readonly number[]): void {
  const isWhole = (amount: number) => amount === topic.loan || amount === topic.needed;
  const index = WHOLE.exec(clause);
  const whole = index ? said[indexes.indexOf(Number(index[1] ?? index[2]))]! : null;
  if (role !== "denied" && whole !== null) {
    // Money is short of what the course needs, and is cut from or paid out of the loan.
    if (whole !== (role === "short" ? topic.needed : topic.loan)) return claims.reject();
  }
  const amounts = role === "denied" ? said : said.filter((_, i) => index === null || indexes[i] !== Number(index[1] ?? index[2]));
  // Two amounts are read only when the words say which one is the whole.
  if (amounts.length > 1 || (said.length > 0 && amounts.length === 0)) return claims.reject();
  const value = amounts[0]!;
  switch (role) {
    case "amount":
      return claims.answer(value);
    case "needed":
      if (value === topic.needed) return;
      // "Needed" alone can name the whole bill. "Still needed" names the gap.
      if (!/(?:still|(?:अभी|अब|फिर) भी)/.test(clause) || /(?:total|course|full|all|altogether|overall|whole|entire|कुल|पूरा|पूरे|पूरी|सब)/.test(clause)) return claims.reject();
      return short(value);
    case "short":
      return short(value);
    case "arrives":
      if (matches(question, value, topic.arrives)) return claims.step(value);
      // "Only 3,600 will come" is a right number with the wrong meaning.
      return [question.truth, topic.fee].some((figure) => isCloseTo(value, figure)) ? claims.reject() : claims.answer(value);
    case "fee":
      // The course has a fee too, and that one is the need.
      if (value === topic.needed && !clause.includes("processing")) return;
      return clause.includes("course") ? claims.reject() : cut(value);
    case "cut":
      return cut(value);
    case "loan":
      return value === topic.loan ? undefined : claims.reject();
    case "denied":
      if (clause.startsWith("out of") ? value !== topic.loan || value !== topic.needed : clause.includes("cover") ? value !== topic.needed : !isWhole(value)) return claims.reject();
      // "I won't get 80,000" says that less arrives. "It won't cover 80,000" only repeats the "no".
      claims.hasReason ||= /(?:get|receive|come|reach|less than|आएंगे|मिलेंगे)/.test(clause);
      return;
    case "reason":
      claims.hasReason = true;
      return;
    case "context":
      // The rest that comes is what the cut leaves. After "76,400 will come" it would be the missing money.
      if (/(?:come|receive|आएंगे|आ जाएंगे|मिलेंगे)/.test(clause) && (!claims.hasReason || claims.steps.some((step) => matches(question, step, topic.arrives)))) claims.reject();
      return;
    case "yes":
    case "no":
      claims.sides.add(role);
      claims.saysCovered ||= role === "yes" && !clause.startsWith("yes");
      if (amounts.length === 0) return;
      // "76,400 is not enough"
      return matches(question, value, topic.arrives) ? claims.step(value) : claims.reject();
    default:
      return claims.reject();
  }

  function short(amount: number): void {
    if (matches(question, amount, topic.arrives)) return claims.reject();
    return isCloseTo(amount, question.truth) ? claims.step(amount) : claims.answer(amount);
  }
  function cut(amount: number): void {
    if (!isCloseTo(amount, topic.fee)) return claims.reject();
    claims.hasReason = true;
    if (isCloseTo(topic.fee, question.truth)) claims.step(amount);
  }
}

function lateCharge(claims: Claims, topic: Of<"late_charge">, question: AmountQuestion, { role, clause }: Statement, amounts: readonly number[], counts: readonly number[]): void {
  const value = amounts[0]!;
  if (topic.missed !== 2 && /(?:^| )(?:both|दोनों)(?: |$)/.test(clause)) return claims.reject();
  const total = topic.charge * topic.missed;
  const isMissed = counts.every((count) => count === topic.missed);
  /** The answers so far are the charge itself, said this many times. */
  const isCharge = (times: number) => claims.answers.length === times && claims.answers.every((said) => said === topic.charge);
  switch (role) {
    case "each":
      if (!isMissed) return claims.reject();
      if (value === topic.charge) {
        claims.step(value);
        // "500 each for two" stops before the answer.
        if (counts.length > 0) claims.expectResult(total);
        return;
      }
      return isCloseTo(value, question.truth) ? claims.reject() : claims.answer(value);
    case "amount":
      if (!isMissed) {
        // "1,000 for two, so 1,500 for three"
        return counts.length === 1 && value === topic.charge * counts[0]! ? claims.step(value) : claims.reject();
      }
      // "500, 500, 1,000"
      if (isCharge(topic.missed) && value !== topic.charge) {
        claims.answers = [];
        claims.expectResult(total);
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
      claims.expectResult(total);
      return;
    case "yes":
      return;
    default:
      return claims.reject();
  }
}

function exitFee(claims: Claims, topic: Of<"exit_fee">, question: AmountQuestion, { role, clause, core }: Statement, amounts: readonly number[], counts: readonly number[]): void {
  const full = topic.monthlyFee * topic.monthsLeft;
  const isUsed = /(?:(?:after|used|used for) N\d+|N\d+ months बाद)/.test(clause);
  const months = /contract/.test(clause) ? topic.termMonths : isUsed ? topic.termMonths - topic.monthsLeft : topic.monthsLeft;
  if (counts.some((count) => count !== months)) return claims.reject();
  claims.hasRemaining ||= /months/.test(clause) && months === topic.monthsLeft;
  switch (role) {
    case "amount":
      // A bare price for a period could refer to the full dues. Require an explicit payment.
      if (clause.includes("months") && !isUsed && !/(?:pay|owe|charge)/.test(core)) {
        return amounts[0] === full ? claims.answer(full) : claims.reject();
      }
      // "The fee for nine months" and "the full amount" are not the charge for leaving.
      if (amounts[0] === undefined || /(?:full|total) (?:fee|amount)/.test(clause) || (clause.includes("fee") && counts.length > 0 && !isUsed)) return claims.reject();
      return claims.answer(amounts[0]);
    case "each":
      // "1,500 a month" leads to the full fee: "at 1,500 that is 13,500, half is 6,750".
      if (amounts[0] !== topic.monthlyFee) return claims.reject();
      claims.expectResult(full);
      if (amounts.length > 1) claims.answer(amounts[1]!);
      return;
    case "full":
      return amounts[0] === full ? claims.answer(full) : claims.reject();
    case "halfOfThat":
      if (claims.answers.length === 1 && claims.answers[0] === full) {
        claims.answers = [];
        claims.expectResult(full / 2);
        return;
      }
      if (claims.answers.length > 0) return claims.reject();
      // "Half the fee" alone does not say which months.
      claims.hasReason ||= claims.hasRemaining && /(?:it|that|them|those|उनका)/.test(clause);
      return;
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

/** Questions built from a business's own terms. Nothing but the amount is read, so a right number with another meaning cannot pass. */
function plainAmount(claims: Claims, topic: Of<"amount">, { role }: Statement, amounts: readonly number[]): void {
  if (role === "yes") return;
  if (role === "amount" || (role === "each" && topic.paid)) return claims.answer(amounts[0]!);
  claims.reject();
}

const figuresOf = (topic: Topic): number[] => {
  switch (topic.kind) {
    case "course_fee":
      return [topic.loan, topic.fee, topic.arrives, topic.needed];
    case "late_charge":
      return [topic.charge, topic.instalment];
    case "exit_fee":
      return [topic.monthlyFee, topic.monthlyFee * topic.monthsLeft];
    case "amount":
      return [];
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
  if (result === null) claims.expectResult(total);
  else if (result !== total) claims.reject();
  // "76,400 + 3,600 = 80,000" is true, and is not an answer.
  else if (topic.kind === "course_fee" && result === topic.loan) return;
  else claims.answer(result);
}

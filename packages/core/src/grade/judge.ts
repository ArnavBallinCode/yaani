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
  /** The missing money was named, so "the rest will come" has a meaning. */
  isShort = false;
  /** The months that are left were named, so "half of that" has a meaning. */
  hasRemaining = false;
  /** The fee for all the months left was named as that, so it may be a step to the share that is paid. */
  hasFullFee = false;
  /** Amounts said not to be the answer. */
  denied: number[] = [];
  /** "500 in total": the charge for one was called the total, so 1,000 cannot follow it. */
  saidChargeIsTotal = false;
  /** The parts of a total that were named: what is paid each time, and what is paid once. */
  parts = new Set<"each" | "once">();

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
  // A single rounded amount can prompt a follow-up. In an explanation with
  // several figures, an exact shortfall must not mask an inconsistent deposit.
  if (topic.kind === "course_fee" && topic.asksCover && text.amounts.length > 1) {
    const figures = [topic.loan, topic.needed, topic.arrives, topic.fee, topic.needed - topic.arrives];
    if (text.amounts.some(({ value }) => !figures.includes(value))) claims.reject();
  }
  if (topic.kind === "late_charge" && !validDisbursal(statements, text, topic)) claims.reject();
  statements.forEach((statement, i) => {
    // After the answer a denial takes it back. A plain "no" may still open a full one: "no, it will not cover the fee".
    const next = statements[i + 1];
    // Adding two payments is different from adding the penalties on them.
    if (topic.kind === "late_charge" && !clearCharge(statement, next)) return claims.reject();
    // A pause between two opening negatives still counts as a repeated "no".
    // "नहीं, नहीं हो पाएगा" is one "no" and its verb.
    if (next && /^(?:no|नहीं|ना) (?:no|नहीं|ना)(?: |$)/.test(`${statement.clause} ${next.clause}`) && !/^नहीं (?:हो पाएगी|भर)/.test(next.clause)) return claims.reject();
    const opensNo = /^(?:no|नहीं)$/.test(statement.clause) && next?.role === "no" && !isDenial(next);
    if (claims.hasContent && isDenial(statement) && !opensNo) return claims.reject();
    const amounts = statement.amounts.map((i) => text.amounts[i]!.value);
    const counts = statement.counts.map((i) => text.counts[i]!.value);
    if (statement.role === "totalReference") {
      // A speaker can name the total after the amount. A per-instalment charge cannot be that total.
      const previous = statements[i - 1];
      if (topic.kind !== "late_charge" || previous?.role !== "amount" || previous.amounts.length !== 1 ||
        claims.answers.length !== 1 || text.amounts[previous.amounts[0]!]!.value !== claims.answers[0] ||
        !matches(question, claims.answers[0]!, question.truth)) claims.reject();
      return;
    }
    if (statement.role === "feeReference" || statement.role === "shortReference") {
      if (topic.kind !== "course_fee") return claims.reject();
      const expected = statement.role === "feeReference" ? topic.fee : topic.needed - topic.arrives;
      const previous = statements[i - 1]?.amounts;
      const before = previous?.length === 1 ? text.amounts[previous[0]!]!.value : null;
      if (before !== null && statements[i - 1]!.role === "arrives" && matches(question, before, topic.arrives)) {
        // "Only 76,400 will come, because of the fee" gives the reason.
        if (statement.role === "feeReference" && statement.clause.startsWith("of")) return void (claims.hasReason = true);
        // "3,600 is cut, so 76,400 comes. It is short by that much": the cut was named before.
        if (topic.asksCover && statement.role === "shortReference" && claims.steps.includes(question.truth)) return;
      }
      // "No, because of the fee. 76,400 will come": the fee alone does not say what it does, so the rest must.
      if (statement.role === "feeReference" && statement.clause.startsWith("of") && statements[i - 1]?.role === "no") return;
      if (previous?.length !== 1 || !isCloseTo(text.amounts[previous[0]!]!.value, expected)) claims.reject();
      return;
    }
    if (topic.kind === "course_fee" && topic.asksCover && statement.role === "amount" && !matches(question, amounts[0]!, topic.arrives)) {
      // "I won't get the full 80,000, only 3,600" and "no, just 3,600" can mean that only 3,600 will come.
      if (isAboutArriving(statements[i - 1]) || saysOnly(text, statement.amounts[0]!)) return claims.reject();
    }
    if (statement.role === "sum") addSum(claims, topic, statement, text);
    else if (statement.role === "share") addShare(claims, topic, statement, text);
    else if (statement.role === "rate") addRate(claims, topic, statement, text);
    else if (topic.kind === "course_fee") courseFee(claims, topic, question, statement, amounts);
    else if (topic.kind === "late_charge") lateCharge(claims, topic, question, statement, amounts, counts);
    else if (topic.kind === "exit_fee") exitFee(claims, topic, statement, amounts, counts);
    else plainAmount(claims, topic, statement, amounts, counts);
  });

  const { answers, steps } = claims;
  // "1,200 a month for three months, that's 4,100" leaves out the joining fee.
  if (topic.kind === "amount" && topic.figures.length > 2 && claims.parts.size === 1) claims.reject();
  if (topic.kind === "late_charge" && answers.length === 2 &&
    answers.every(value => value === topic.charge * topic.missed) && repeatsTotal(text)) answers.pop();
  if (answers.length > 1 || claims.owed !== null) claims.reject();
  // One conclusion. "1,600 short but 3,600 short" holds the right amount and takes it back.
  const isAccepted = (amount: number) => [...question.acceptedAmounts, question.truth].some((right) => matches(question, amount, right));
  if (steps.length > 0 && !answers.every(isAccepted)) claims.reject();
  // Once a per-miss rate or an intermediate total is given, the working
  // determines an exact result. Never round a conflicting total into a pass.
  if (topic.kind === "late_charge" && steps.length && answers.some(value => value !== topic.charge * topic.missed)) claims.reject();
  const truth = [...answers, ...steps].find((said) => isCloseTo(said, question.truth));
  // "1,000 for two and 500 for one" stops before the answer.
  if (answers.length === 0 && truth === undefined && new Set(steps).size > 1) claims.reject();
  const answer = truth ?? answers[0] ?? steps[0] ?? null;
  return { understood: !claims.rejected, answer, sides: claims.sides, hasReason: claims.hasReason, saysCovered: claims.saysCovered };
}

/** "No", "not at all", "it will not": a no that names nothing the loan fails to do. */
const isDenial = ({ role, core }: Statement): boolean =>
  role === "no" && !/(?:cover|enough|sufficient|complete|paid|short|gap|less|pay (?:for )?(?:everything|full|whole|course|fee|it all|all)|कम|भरेगी|भर |पूरे|काफी)/.test(core);

/** "I will not get the full 80,000", "what is left will come", "after the fee". An amount alone after it is what arrives. */
const isAboutArriving = (statement: Statement | undefined): boolean =>
  statement !== undefined && (/^(?:after|once) /.test(statement.clause) ||
    (/(?:^| )(?:get|receive|come|reach|remaining|आएंगे|आ जाएंगे|मिलेंगे|पहुंचेंगे)(?: |$)/.test(statement.clause) && !/(?:fee|charge|cut|short|कट|काट)/.test(statement.clause)));

const ONLY_BEFORE = /(?:^|[^\p{L}\p{M}])(?:only|just|merely|barely|सिर्फ़?|केवल|मात्र|बस|फक्त|केवळ|sirf|keval|bas|fakt)(?:\s+(?:about|around|some|लगभग|करीब|साधारण|जवळपास))?\s*(?:₹|rs\.?|रु\.?)?\s*$/iu;
const ONLY_AFTER = /^\s*(?:\/-\s*)?(?:(?:rupees?|rs\.?|रुपये|रुपए|रु\.?|rupaye|rupay)?\s*(?:only|ही|मात्र|फक्त|hi)|(?:रुपये|रुपया)?च)(?![\p{L}\p{M}])/iu;
/** "Only 3,600", "3,600 ही". */
function saysOnly({ raw, amounts }: AnswerText, index: number): boolean {
  const { start, end } = amounts[index]!;
  return ONLY_BEFORE.test(raw.slice(0, start)) || ONLY_AFTER.test(raw.slice(end));
}

/** The amount that the clause takes from: "80,000 में से 3,600", "3,600 less than 80,000", "76,400 instead of 80,000". */
const WHOLE = /(?:out of|from|than|instead of) (?:(?:full|whole) )?#(\d+)|#(\d+) (?:में से|का loan (?:में )?से|का (?:bill|course|(?:course का )?fee) का लिए)/;

/** What the course needs, named after the missing money: "3,600 short for the 80,000 bill", "76,400 is not enough for 80,000". */
const NEED_NAMED = /#\d+ .*\bfor (?:(?:full|whole|course|fee|bill|of) )*#(\d+)/;

/** "It will not cover 80,000" is about what the course needs. "80,000 will not come" is about what arrives. */
const IS_ABOUT_NEED = /cover|paid|fee|bill|enough|sufficient/;

/** The amount cut before the one that is named: "after 3,600 is cut, 76,400", "3,600 कटकर 76,400". */
const CUT_BEFORE = /after (?:(?:they|people|bank|company|lender|loan|cut|taken?|out|processing|fee|charge|of) )*#(\d+)|#(\d+) (?:का )?(?:(?:processing )?(?:fee|charge) )?(?:processing (?:में |का )?)?(?:कटकर|(?:cut|कट) होकर|(?:cut|कट|काट) (?:करके|कर|का)|घटाकर|minus करके|(?:कटने|घटाने) (?:का बाद|पर|से))/;
const indexIn = (pattern: RegExp, clause: string): number | null => {
  const found = pattern.exec(clause);
  return found && Number(found[1] ?? found[2]);
};

type Of<K extends Topic["kind"]> = Extract<Topic, { kind: K }>;

function courseFee(claims: Claims, topic: Of<"course_fee">, question: AmountQuestion, statement: Statement, said: readonly number[]): void {
  const { role, clause, amounts: indexes } = statement;
  // "How much will reach you?" has nothing to say "no" to, so a "no" there may deny the amount after it.
  if (role === "no" && !topic.asksCover && isDenial(statement)) return claims.reject();
  const isWhole = (amount: number) => amount === topic.loan || amount === topic.needed;
  if (role === "disbursed") {
    // These statements give the loan first and the credit last. When the
    // deduction is also named, require the whole equation to balance exactly.
    const credit = said.at(-1);
    if (said[0] !== topic.loan || credit !== topic.arrives || topic.loan - topic.fee !== credit ||
      (said.length === 3 && said[1] !== topic.fee) || (said.length !== 2 && said.length !== 3)) return claims.reject();
    claims.step(credit);
    claims.hasReason = true;
    return;
  }
  const isAboutNeed = role === "short" || role === "no";
  const wholeAt = indexIn(WHOLE, clause) ?? (isAboutNeed ? indexIn(NEED_NAMED, clause) : null);
  const whole = wholeAt === null ? null : said[indexes.indexOf(wholeAt)]!;
  // "After 3,600 is cut" alone is about the cut. Beside another amount it must be the fee.
  const cutAt = role === "cut" ? null : indexIn(CUT_BEFORE, clause);
  if (cutAt !== null && !isCloseTo(said[indexes.indexOf(cutAt)]!, topic.fee)) return claims.reject();
  if (role !== "denied" && whole !== null) {
    // Money is short of what the course needs, and is cut from or paid out of the loan.
    if (whole !== (isAboutNeed ? topic.needed : topic.loan)) return claims.reject();
  }
  const amounts = role === "denied" ? said : said.filter((_, i) => indexes[i] !== wholeAt && indexes[i] !== cutAt);
  // Two amounts are read only when the words say which one is the whole.
  if (amounts.length > 1 || (said.length > 0 && amounts.length === 0)) return claims.reject();
  const value = amounts[0]!;
  switch (role) {
    case "amount":
      // "It comes to 3,600 after the cut" says that 3,600 arrives.
      if (topic.asksCover && /(?:^| )after |कट|काट|घटा/.test(clause) && !matches(question, value, topic.arrives)) return claims.reject();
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
      if (topic.asksCover && value === topic.needed && !clause.includes("processing")) return;
      return /(?:course|full|whole|total|पूरे)/.test(clause) ? claims.reject() : cut(value);
    case "cut":
      return cut(value);
    case "loan":
      return value === topic.loan ? undefined : claims.reject();
    case "denied":
      if (clause.startsWith("out of") ? value !== topic.loan || value !== topic.needed : IS_ABOUT_NEED.test(clause) ? value !== topic.needed : !isWhole(value)) return claims.reject();
      // "I won't get 80,000" says that less arrives. "It won't cover 80,000" only repeats the "no".
      claims.hasReason ||= /(?:^| )(?:get|receive|come|reach|less than|आएंगे|मिलेंगे)(?: |$)/.test(clause);
      if (IS_ABOUT_NEED.test(clause)) claims.sides.add("no");
      return;
    case "reason":
      claims.hasReason = true;
      return;
    case "context":
      // The rest that comes is what the cut leaves. After "76,400 will come" it would be the missing money.
      if (/(?:come|receive|आएंगे|आ जाएंगे|मिलेंगे)/.test(clause) && ((!claims.hasReason && !claims.isShort) || claims.steps.some((step) => matches(question, step, topic.arrives)))) claims.reject();
      return;
    case "yes":
    case "no":
      claims.sides.add(role);
      claims.saysCovered ||= role === "yes" && !clause.startsWith("yes");
      if (amounts.length === 0) return;
      // "80,000 will not be enough" is the loan itself, so the missing money still has to be named.
      if (value === topic.loan) return;
      // "76,400 is not enough"
      return matches(question, value, topic.arrives) ? claims.step(value) : claims.reject();
    default:
      return claims.reject();
  }

  function short(amount: number): void {
    if (matches(question, amount, topic.arrives)) return claims.reject();
    // "2,500 less, so 47,500" is about the cut when the question asks what arrives.
    if (!topic.asksCover && isCloseTo(amount, topic.fee)) return cut(amount);
    if (!isCloseTo(amount, question.truth)) return claims.answer(amount);
    claims.isShort = true;
    claims.step(amount);
  }
  function cut(amount: number): void {
    if (!isCloseTo(amount, topic.fee)) return claims.reject();
    claims.hasReason = true;
    if (isCloseTo(topic.fee, question.truth)) claims.step(amount);
  }
}

/** 2 for "the second time". 0 when no such word is there. */
const nthIn = (clause: string): number => ["first|पहली", "second|दूसरी", "third|तीसरी"].findIndex((words) => new RegExp(`(?:^| )(?:${words})(?: |$)`).test(clause)) + 1;

/** A bare total after naming the regular payments could be their sum. */
function clearCharge({ role, clause }: Statement, next?: Statement): boolean {
  const duesFirst = role === "dues" || (role === "context" && next && /(?:owe|have to pay) (?:my )?instalments$/.test(clause));
  const combined = /\bboth (?:instalments|payments) (?:put )?together\b|instalments का total /.test(clause);
  if (!duesFirst && !combined) return true;
  const total = duesFirst || role === "context" ? next?.clause : clause;
  return (!duesFirst || next?.role === "amount") && !!total &&
    /(?:^| )(?:penalty|charge|fee|extra|फाइन|अलावा|अलग|ऊपर से)(?: |$)/.test(total);
}

/** A loan recap is only context. It needs a separate, exact late charge
 * and cannot lend a true amount or a reason to the answer. */
function validDisbursal(statements: Statement[], text: AnswerText, topic: Of<"late_charge">): boolean {
  const recap = statements.filter(s => s.role === "loan" || s.role === "cut" || s.role === "arrives");
  if (!recap.length) return true;
  const facts = topic.disbursal;
  if (!facts || facts.loan - facts.fee !== facts.arrives) return false;
  for (const { role, amounts } of recap) {
    const [figure, other] = amounts.map(i => text.amounts[i]!.value);
    if (role === "loan" && (figure !== facts.loan || other !== undefined)) return false;
    if (role === "cut" && (figure !== facts.fee || (other !== undefined && other !== facts.loan))) return false;
    if (role === "arrives" && (figure !== facts.arrives || (other !== undefined && other !== facts.fee))) return false;
  }
  const answers = statements.filter(s => s.role === "amount");
  const total = answers[0];
  if (answers.length !== 1 || !total || total.amounts.length !== 1) return false;
  if (text.amounts[total.amounts[0]!]!.value !== topic.charge * topic.missed) return false;
  return /(?:^| )(?:extra|penalty|late (?:charge|fee))(?: |$)/.test(total.clause) ||
    statements.some(s => s.role === "each" && /(?:extra|miss|instalments)/.test(s.clause));
}

function startsWithTotal(text: AnswerText): boolean {
  return /^(?:it (?:is|will be) |total )?#0(?: extra)?$/.test(text.clauses[0]?.join(" ") ?? "");
}

/** Only an explicit restatement can name the same total twice. Two bare
 * amounts may be different charges, even if the numbers are identical. */
function repeatsTotal(text: AnswerText): boolean {
  if (!startsWithTotal(text) || text.amounts.length !== 2) return false;
  const again = text.clauses.slice(1).flat().join(" ");
  if (/^(?:yes )?(?:(?:in )?total #1|that is #1|#1 (?:in all|in total|total))$/.test(again)) return true;
  if (/^yes #1(?: extra| होंगे| ज्यादा(?: देने होंगे)?)?$/.test(again)) return true;
  // "Just" and "only" are normally fillers. Keep their scope here.
  return again === "#1" && /^(?:just|only) (?:a )?#(?: rupees)?$/.test(text.said.at(-1)!.join(" "));
}

function lateCharge(claims: Claims, topic: Of<"late_charge">, question: AmountQuestion, { role, clause }: Statement, amounts: readonly number[], counts: readonly number[]): void {
  const value = amounts[0]!;
  if (topic.missed !== 2 && /(?:^| )(?:both|दोनों)(?: |$)/.test(clause)) return claims.reject();
  if (topic.missed !== 3 && /(?:^| )तीनों(?: |$)/.test(clause)) return claims.reject();
  const total = topic.charge * topic.missed;
  const isMissed = counts.every((count) => count === topic.missed);
  /** The answers so far are the charge itself, said this many times. */
  const isCharge = (times: number) => claims.answers.length === times && claims.answers.every((said) => said === topic.charge);
  switch (role) {
    case "loan":
    case "cut":
    case "arrives":
      return; // Checked by validDisbursal and kept out of the calculation.
    case "dues":
      if (!isMissed) claims.reject();
      return;
    case "each":
      if (!isMissed || nthIn(clause) > topic.missed) return claims.reject();
      if (value === topic.charge) {
        claims.step(value);
        // "500 each for two" stops before the answer.
        if (counts.length > 0 && claims.answers.at(-1) !== total) claims.expectResult(total);
        return;
      }
      // "A thousand, five hundred for each one" is heard as 1,500, so ask again.
      return isCloseTo(value, question.truth) || value === total + topic.charge ? claims.reject() : claims.answer(value);
    case "amount":
      if (!isMissed) {
        // "1,000 for two, so 1,500 for three"
        return counts.length === 1 && value === topic.charge * counts[0]! ? claims.step(value) : claims.reject();
      }
      // "500 in total. One is 500, so two make 1,000" and "not 500 and 500, 1,000" contradict themselves.
      if (claims.denied.includes(value) || (claims.saidChargeIsTotal && value !== topic.charge)) return claims.reject();
      claims.saidChargeIsTotal ||= value === topic.charge && /(?:^| )(?:total|in all|altogether|overall|मिलाकर)(?: |$)/.test(clause);
      // "The charge is 500, so 1,000 for two"
      const isTotal = counts.length > 0 || /(?:total|मिलाकर|altogether|together|in all|both|दोनों|तीनों)/.test(clause);
      if (isTotal && value === total && isCharge(1)) claims.answers = [];
      // "1,000. It is 500 for one, so 1,000 for two" says the answer again.
      if (value === total && claims.answers.length === 1 && claims.answers[0] === total && claims.steps.includes(topic.charge)) return claims.step(value);
      // "500, 500, 1,000"
      if (isCharge(topic.missed) && value !== topic.charge) {
        claims.answers = [];
        claims.expectResult(total);
      }
      return claims.answer(value);
    case "denied":
      claims.denied.push(value);
      return isCloseTo(value, question.truth) ? claims.reject() : undefined;
    case "context":
      if (!isMissed) return claims.reject();
      // "1,000, because I missed two": the count is only the reason.
      if (claims.answers.length === 1 && claims.answers[0] === total && /^(?:of|for) |miss|late/.test(clause)) return;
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

function exitFee(claims: Claims, topic: Of<"exit_fee">, { role, clause, core, counts: indexes }: Statement, amounts: readonly number[], counts: readonly number[]): void {
  const full = topic.monthlyFee * topic.monthsLeft;
  /** "After three months" are the ones used. Any other count is the whole contract or the months left. */
  const isAfter = (index: number) => new RegExp(`(?:after|used|used for) N${index}(?!\\d)|N${index} months बाद`).test(clause);
  const isUsed = indexes.some(isAfter);
  const months = indexes.map((index) => (/contract/.test(clause) ? topic.termMonths : isAfter(index) ? topic.termMonths - topic.monthsLeft : topic.monthsLeft));
  if (counts.some((count, i) => count !== months[i])) return claims.reject();
  claims.hasRemaining ||= /months/.test(clause) && (months.length === 0 ? !/contract/.test(clause) : months.includes(topic.monthsLeft));
  // "Half" is this gym's rule. Another business may ask for 40%.
  if (/^half|^reason$/.test(role) && topic.sharePercent !== 50) return claims.reject();
  switch (role) {
    case "amount":
      // A bare price for a period could refer to the full dues. Require an explicit payment.
      if (clause.includes("months") && !isUsed && !/(?:pay|owe|charge|due|दूंगा|देंगे|देने|भरने|भरेगी|लगेंगे)/.test(core)) {
        return amounts[0] === full ? claims.answer(full) : claims.reject();
      }
      // "The fee for nine months" and "the full amount" are not the charge for leaving.
      if (amounts[0] === undefined || /(?:full|total) (?:fee|amount)/.test(clause) || (clause.includes("fee") && counts.length > 0 && !isUsed)) return claims.reject();
      // "Nine months left means 13,500, so I pay 6,750"
      if (claims.hasFullFee && claims.answers.length === 1 && amounts[0] === (full * topic.sharePercent) / 100 && /(?:pay|owe|दूंगा|देने|भरने)/.test(core)) claims.answers = [];
      return claims.answer(amounts[0]);
    case "each":
      // "1,500 a month" leads to the full fee: "at 1,500 that is 13,500, half is 6,750".
      if (amounts[0] !== topic.monthlyFee) return claims.reject();
      claims.expectResult(full);
      if (amounts.length > 1) claims.answer(amounts[1]!);
      return;
    case "full":
      claims.hasFullFee = true;
      return amounts[0] === full ? claims.answer(full) : claims.reject();
    case "halfOfThat":
      // "Of the remaining 13,500 I pay half": the next amount must be that half.
      if (amounts.length > 0) return amounts[0] === full ? claims.expectResult(full / 2) : claims.reject();
      if (claims.answers.length === 1 && claims.answers[0] === full) {
        claims.answers = [];
        claims.expectResult(full / 2);
        return;
      }
      if (claims.answers.length > 0) {
        // "6,750, because half the fee has to be paid" says why. In "6,750, half of that" the answer is another amount.
        return claims.answers.at(-1) === full / 2 && /half(?: of)? fee/.test(clause) ? undefined : claims.reject();
      }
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

/** Other money that the person pays. The words around the amount are known, so a right number with another meaning cannot pass. */
function plainAmount(claims: Claims, topic: Of<"amount">, { role, clause }: Statement, amounts: readonly number[], counts: readonly number[]): void {
  const value = amounts[0]!;
  if (role === "yes" || role === "context") return;
  const isWholeTime = !/N\d+ months/.test(clause) || counts.every((count) => count === topic.count);
  if (!isWholeTime) return claims.reject();
  if (role === "amount") return claims.answer(value);
  if (role !== "part") return claims.reject();
  // "1,200 a month", "3,600 for three months", "500 for joining": each part must be its own figure.
  const [price, fee, start] = topic.figures;
  const figure = /months? for N/.test(clause) ? price : /N\d+ months/.test(clause) ? fee : /month/.test(clause) ? price : start;
  if (topic.count === null || value !== figure) return claims.reject();
  claims.parts.add(figure === start ? "once" : "each");
  claims.step(value);
  if (amounts.length > 1) claims.answer(amounts[1]!);
}

/** "3% of 10,000 is 300". The share and what it is taken of must be this question's own. */
function addShare(claims: Claims, topic: Topic, { clause, percents, counts, amounts }: Statement, text: AnswerText): void {
  const share = shareOf(topic);
  const said = amounts.map((i) => text.amounts[i]!.value);
  // "40% of it" is of the amount before. "40% of nine months" is of the fees for the months that are left.
  const isOfThat = /P\d+ of (?:it|that|them|those)|उनका P/.test(clause);
  const isOfMonths = topic.kind === "exit_fee" && /months/.test(clause) && counts.every((i) => text.counts[i]!.value === topic.monthsLeft);
  const of = isOfThat ? claims.answers.at(-1) : isOfMonths ? share?.of : said.shift();
  const result = said[0];
  if (!share || text.percents[percents[0]!]!.value !== share.percent || of !== share.of) return claims.reject();
  if (isOfThat) claims.answers = claims.answers.filter((answer) => answer !== share.of);
  const total = (share.of * share.percent) / 100;
  // "300, 3% of 10,000" gives the result first.
  if (result === undefined && claims.answers.at(-1) === total) return;
  if (result === undefined) claims.expectResult(total);
  else if (result === total) claims.answer(result);
  else claims.reject();
}

const shareOf = (topic: Topic): { percent: number; of: number } | null =>
  topic.kind === "amount" ? topic.share : topic.kind === "exit_fee" ? { percent: topic.sharePercent, of: topic.monthlyFee * topic.monthsLeft } : null;

/** "3 rupees for every 100": the same as 3%. */
function addRate(claims: Claims, topic: Topic, { clause, amounts, counts }: Statement, text: AnswerText): void {
  const share = shareOf(topic);
  const said = amounts.map((i) => text.amounts[i]!.value);
  const isHundredFirst = /# ?\d+ पर/.test(clause);
  const hundred = clause.includes("सैकडा") ? 100 : isHundredFirst || counts.length > 0 ? said.shift() : said.splice(1, 1)[0];
  const rate = counts.length > 0 ? text.counts[counts[0]!]!.value : said.shift();
  if (!share || hundred !== 100 || rate !== share.percent) return claims.reject();
  const total = (share.of * share.percent) / 100;
  if (said[0] === undefined) return claims.answers.at(-1) === total ? undefined : claims.expectResult(total);
  return said[0] === total ? claims.answer(total) : claims.reject();
}

const figuresOf = (topic: Topic): number[] => {
  switch (topic.kind) {
    case "course_fee":
      return [topic.loan, topic.fee, topic.arrives, topic.needed];
    case "late_charge":
      return topic.instalment === null ? [topic.charge] : [topic.charge, topic.instalment];
    case "exit_fee":
      return [topic.monthlyFee, topic.monthlyFee * topic.monthsLeft];
    case "amount":
      return [...topic.figures];
  }
};

/** Recalculates working, which may use only this document's figures and the question's own count. */
function addSum(claims: Claims, topic: Topic, statement: Statement, text: AnswerText): void {
  const count = topic.kind === "late_charge" ? topic.missed : topic.kind === "exit_fee" ? topic.monthsLeft : topic.kind === "amount" ? topic.count : null;
  const figures = figuresOf(topic);
  if (topic.kind === "late_charge" && statement.core.includes(" on top of #")) {
    // One additional charge plus the subtotal for the earlier misses, followed by the new total.
    const [extra, previous, total] = statement.amounts.map(i => text.amounts[i]!.value);
    if (extra !== topic.charge || previous !== topic.charge * (topic.missed - 1) || total !== extra + previous) return claims.reject();
    return claims.answer(total);
  }
  // "500 each time, so two times 1,000". Without the charge for one, "two times 1,000" is 2,000.
  if (topic.kind === "late_charge" && /^N\d+ times #\d+$/.test(statement.clause)) {
    const [times, said] = [text.counts[statement.counts[0]!]!.value, text.amounts[statement.amounts[0]!]!.value];
    // "One time 500, two times 1,000"
    if (times === 1 && said === topic.charge) return claims.step(said);
    if (claims.steps.includes(topic.charge) && times === count && said === topic.charge * times) return claims.answer(said);
  }
  let clause = statement.clause.replace(/ works? out to /, " equals ").replace(/^(?:(?:it|that|this) )?(?:is|will be|would be) /, "");
  // "Missed twice, so 500 and 500 make 1,000": the count says when, and is not part of the sum.
  const when = topic.kind === "late_charge" ? /^(?:अगर )?N(\d+) (?:times|instalments) miss (?=#)/.exec(clause) : null;
  if (when) {
    if (text.counts[Number(when[1])]!.value !== count) return claims.reject();
    clause = clause.slice(when[0].length);
  }
  const values: number[] = [];
  // "Nine months of 1,500", "three months' 3,600": the count belongs to the amount beside it, which is the price or that many times the price.
  const own = /^(?:N(\d+) months (?:का |of |for |at )?#(\d+)|#(\d+) (?:for|का) N(\d+) months)(?: का हिसाब से)?(?= |$)/.exec(clause);
  if (own) {
    const times = text.counts[Number(own[1] ?? own[4])]!.value;
    const said = text.amounts[Number(own[2] ?? own[3])]!.value;
    const price = figures.find((figure) => figures.includes(figure * times));
    if (times !== count || price === undefined || (said !== price && said !== price * times)) return claims.reject();
    values.push(price * times);
    clause = clause.slice(own[0].length).trim();
  }
  // "1,200 times 3 plus 500"
  const times = /^(?:#(\d+) (?:times|x|into|गुना) N(\d+)|N(\d+) times #(\d+))(?= (?:plus|and|और) )/.exec(clause);
  if (times) {
    const price = text.amounts[Number(times[1] ?? times[4])]!.value;
    const all = price * text.counts[Number(times[2] ?? times[3])]!.value;
    if (text.counts[Number(times[2] ?? times[3])]!.value !== count || !figures.includes(price) || !figures.includes(all)) return claims.reject();
    values.push(all);
    clause = clause.slice(times[0].length).trim();
  }
  let operator: "+" | "-" | "x" | null = null;
  let result: number | null = null;
  let isResult = own?.[0].endsWith("से") ?? false;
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
    if (next === null) isResult ||= /^(?:=|is|equals|means|makes?|that|है|होंगे|हो|मिलाकर)$/.test(token);
    else if (operator !== null && operator !== next) ok = false;
    else operator = next;
  }
  if (/^(?:subtract|take)/.test(clause)) values.reverse();
  // Rupees are added to and taken from rupees, and multiplied only by counts.
  const rupees = values.filter((value) => figures.includes(value)).length;
  if (!ok || (operator === null && !own) || (operator === "x" ? rupees !== 1 : rupees !== values.length)) return claims.reject();
  const total = values.reduce((sum, value) => (operator === "+" ? sum + value : operator === "-" ? sum - value : sum * value));
  // A separate explanation can follow the total. Check the exact charge,
  // count and calculation before treating it as working for the first answer.
  if (topic.kind === "late_charge" && result === null && total === topic.charge * topic.missed &&
    claims.answers.length === 1 && claims.answers[0] === total && text.clauses.length === 2 &&
    startsWithTotal(text) && statement.amounts.every(i => text.amounts[i]!.value === topic.charge) &&
    /^(?:#1 (?:x|times|into|गुना) N0|#1 N0 times|N0 (?:x|times|into) #1|#1(?: (?:plus|और) #\d+)+)$/.test(text.clauses[1]!.join(" "))) return;
  // A sum of figures names every part it needs.
  if (topic.kind === "amount") claims.parts = new Set(["each", "once"]);
  if (result === null) claims.expectResult(total);
  else if (result !== total) claims.reject();
  // "76,400 + 3,600 = 80,000" is true, and is not an answer.
  else if (topic.kind === "course_fee" && result === topic.loan) return;
  else claims.answer(result);
}

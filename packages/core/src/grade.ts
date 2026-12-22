// Combines the evidence for one answer. The rule numbers are the rows of the table in docs/SPEC.md, section 4.
import { readAmounts, type AmountLang } from "./amounts";
import { isCloseTo } from "./fixtures/calc";
import { isSelfCorrection } from "./grade/correction";
import { doubtAmount, hasLeftover, isNegated, isPerUnit, type AmountDoubt } from "./grade/doubts";
import { hasWordsForReason, readPhrases } from "./grade/phrases";
import { parseAnswer, type AnswerText } from "./grade/text";
import { statements, topicOf, type Topic } from "./grade/topics";
import type { AmountQuestion, CheckVersion, Verdict, YesNo } from "./types";

export { readGuess } from "./grade/guess";

/** Everything the server asks Prism about one answer. `reason_match` is judged against the question's `rubric`. */
export const PRISM_LABELS = ["yes", "no", "reason_match", "ack_only", "dont_know", "question", "off_topic"] as const;
export type PrismLabel = (typeof PRISM_LABELS)[number];
/** The probability of each label, not Prism's `confidence` field. Labels are independent, not a split of 1. */
export type PrismResult = Readonly<Partial<Record<PrismLabel, number>>>;

export const DEFAULT_PRISM_THRESHOLD = 0.85;

export interface GradeInput<K extends string = string> {
  readonly question: CheckVersion<K> | AmountQuestion<K>;
  readonly version: "first" | "retry";
  readonly isFollowUp: boolean;
  /** What the person said or typed. */
  readonly original: string;
  readonly lang: AmountLang;
  /** The English of the same answer. Leave out when there is none, as for a typed English answer. */
  readonly english?: string | null;
  /** Leave out when Prism was not asked or failed. */
  readonly prism?: PrismResult | null;
  /** The amount 105B chose after `needs105b`. Null means it was asked and could not choose. */
  readonly pick?: number | null;
  readonly threshold?: number;
}

export type Rule = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;
export type Doubt = AmountDoubt | "unreadable_number" | "instructions" | "dont_know" | "question" | "wrong_side" | "per_unit";

export interface GradeResult<K extends string = string> {
  readonly verdict: Verdict;
  readonly rule: Rule;
  /** The accepted amount that was said, or null. */
  readonly matchedAmount: number | null;
  /** The script for a known mistake or a near miss, or null for the verdict's usual reply. */
  readonly reply: K | null;
  /** The answer corrects itself. Ask 105B for the final amount, then grade again with `pick`. */
  readonly needs105b: boolean;
  /** Why evidence that was read is not trusted. For logs and tests. */
  readonly doubt: Doubt | null;
}

type Side = YesNo | "both" | null;

export function grade<K extends string>(input: GradeInput<K>): GradeResult<K> {
  const { question, version, isFollowUp } = input;
  const give = (verdict: Verdict, rule: Rule, more: Partial<GradeResult<K>> = {}): GradeResult<K> => ({
    verdict, rule, matchedAmount: null, reply: null, needs105b: false, doubt: null, ...more,
  });

  // Rule 1
  if (!/[\p{L}\p{N}]/u.test(input.original)) return give("unclear", 1);
  let texts = [parse(input.original, input.lang)];
  if (input.english != null) texts.push(parse(input.english, "en"));
  if (texts.some(({ numbers }) => numbers.some((number) => number.unreadable))) {
    return give("unclear", 1, { doubt: "unreadable_number" });
  }

  const check = "kind" in question ? question : null;
  const situation = check?.kind === "situation" ? check : null;
  const topic = topicOf(question.question);
  const noIsAnAnswer = situation?.expectedYesNo === "no";
  const phrases = texts.map(readPhrases);
  if (phrases.some(({ injection }) => injection)) return give("unclear", 15, { doubt: "instructions" });

  // Rule 2
  /** Where a yes or no is looked for. The "no" of "500, no, 1,000" is a correction, not an answer. */
  let sideTexts = texts;
  let sets = texts.map((text) => amountsLeft(text, question, noIsAnAnswer, topic));
  if (sets.length === 2 && !sameNumbers(sets[0]!, sets[1]!)) return give("unclear", 2);

  const prism = readPrism(input.prism, input.threshold);
  const bare = phrases.some(({ bareYesNo }) => bareYesNo);
  const accepts = (value: number): boolean => question.acceptedAmounts.some((accepted) => isCloseTo(value, accepted));
  const reason =
    prism.has("reason_match") && !prism.has("off_topic") && version === "first" && !bare && texts.every(hasWordsForReason) &&
    !texts.some(({ all }) => topic?.refutesReason(all));
  const sidesIn = (from: readonly AnswerText[]): YesNo[] => [
    ...from.map(readPhrases).flatMap(({ yes, no }): YesNo[] => [...(yes ? ["yes" as const] : []), ...(no ? ["no" as const] : [])]),
    ...from.flatMap(({ clauses }) => statements(topic, clauses)),
  ];
  const doubtsAbout = (value: number, together: readonly number[] = []): Doubt | null => {
    if (phrases.some(({ dontKnow }) => dontKnow)) return "dont_know";
    if (phrases.some(({ question }) => question)) return "question";
    const role = !accepts(value) ? null : isCloseTo(value, question.truth) ? "asked_for" : "related";
    const context = { value, together, noIsAnAnswer, topic, role } as const;
    return texts.map((text) => doubtAmount(text, context)).find((found) => found !== null) ?? null;
  };

  // Rule 3
  if (sets[0]!.length > 1) {
    const corrected = sets[0]!.length === 2 && isSelfCorrection(texts[0]!) && texts.every(({ amounts }) => amounts.length === 2);
    if (!corrected) {
      // "3,600 is cut, so 76,400 comes": every amount is right, and Prism confirms how they fit together.
      const amounts = sets[0]!;
      const side = withPrism(oneSide(sidesIn(texts)), bare, prism);
      const explained =
        situation !== null && !isFollowUp && reason && amounts.every(accepts) && (side === null || side === situation.expectedYesNo) &&
        !texts.some(hasLeftover) && !texts.some(isPerUnit) && amounts.every((value) => doubtsAbout(value, amounts) === null);
      return explained ? give("correct", 3) : give("unclear", 3);
    }
    if (input.pick === undefined) return give("unclear", 3, { needs105b: true });
    // The pick counts only if both texts end on it: a correction replaces what came before.
    if (input.pick === null || texts.some(({ amounts }) => amounts[1]!.value !== input.pick)) return give("unclear", 3);
    const lang = (i: number): AmountLang => (i === 0 ? input.lang : "en");
    const openings = texts.map((text, i) => parse(text.raw.slice(0, text.amounts[0]!.start), lang(i)));
    texts = texts.map((text, i) => parse(text.raw.slice(text.amounts[1]!.start), lang(i)));
    sideTexts = [...openings, ...texts];
    sets = texts.map(() => [input.pick!]);
  }

  const amount = sets[0]![0] ?? null;

  if (amount === null) {
    // Rules 4 to 6. A bare yes or no is clear to code, so Prism cannot turn it into something else.
    if (phrases.some(({ ack }) => ack) || (!bare && prism.has("ack_only"))) return give("ack_only", 4);
    if (phrases.some(({ dontKnow }) => dontKnow) || (!bare && prism.has("dont_know"))) return give("dont_know", 5);
    if (phrases.some(({ question }) => question) || (!bare && prism.has("question"))) return give("question", 6);
  }
  if (texts.some(hasLeftover)) return give("unclear", 15, { doubt: "unreadable_number" });

  const said = sidesIn(sideTexts);
  const codeSide = oneSide(said);
  const isAccepted = amount !== null && accepts(amount);
  let doubt = amount === null ? null : doubtsAbout(amount);
  const isNearMiss = amount !== null && !isAccepted && question.nearMissAmounts.some((near) => isCloseTo(amount, near));
  const mistake = question.knownMistakes.find((known) => amount !== null && isCloseTo(amount, known.amount))?.reply ?? null;
  const perUnit = isAccepted && texts.some(isPerUnit);

  if (!situation) {
    if (amount !== null) {
      const contradicts =
        topic !== null && (sideTexts.some(({ clauses }) => statements(topic, clauses).some((side) => side !== topic.expected)) ||
          (topic.expected === "yes" && said.includes("no")));
      doubt ??= contradicts ? "wrong_side" : perUnit ? "per_unit" : null;
      if (doubt !== null) return give("unclear", 15, { doubt });
      if (isAccepted) return give("correct", 7, { matchedAmount: amount });
      if (isNearMiss) return give("unclear", 8, { reply: question.nearMissReply });
      return give("wrong", 9, { reply: mistake });
    }
    // A follow-up whose fixture has a rubric takes the reason as well: "How much, or how is it worked out?"
    const side = withPrism(codeSide, bare, prism);
    if (!check && isFollowUp && question.rubric !== null && reason && (side === null || side === topic?.expected)) {
      return give("correct", 13);
    }
    return give("unclear", 15);
  }

  // "Half of 1,500 for each month" is the rule, not a doubtful total.
  if (isNearMiss && doubt === "multiplied") doubt = null;
  if (doubt !== null) return give("unclear", 15, { doubt });

  const side = withPrism(codeSide, bare, prism);
  const expected = situation.expectedYesNo;
  const isRight = side !== null && side === expected;
  const isWrong = expected !== null && side !== null && side !== "both" && !isRight;
  const reply = isNearMiss ? question.nearMissReply : null;

  if (isAccepted) {
    if (isWrong || side === "both") return give("unclear", 10);
    if (perUnit) return give("unclear", 15, { doubt: "per_unit" });
    return give("correct", 12, { matchedAmount: amount });
  }
  if (amount !== null && !isNearMiss) return give("wrong", 11, { reply: mistake });
  if (isWrong) return give("wrong", 11);
  // Yes and no at once is neither right nor "none".
  if (side === "both") return give("unclear", 15);
  if (reason) return give("correct", 13);
  // On a retry Yaani has just said the near miss aloud, so it needs the missing part, not another try at hearing.
  if (isRight || (version === "retry" && (isNearMiss || prism.has("reason_match")))) return give("follow_up", 14, { reply });
  return give("unclear", 15, { reply });
}

const parse = (raw: string, lang: AmountLang): AnswerText => parseAnswer(raw, readAmounts(raw, lang));

/**
 * The different rupee amounts, without those quoted from the question. A quoted amount goes when another one is
 * present, or when it is denied: "no, it won't cover 80,000" claims no amount.
 */
function amountsLeft(text: AnswerText, question: AmountQuestion, noIsAnAnswer: boolean, topic: Topic | null): number[] {
  const values = [...new Set(text.amounts.map(({ value }) => value))];
  const others = values.filter((value) => !question.quotedAmounts.includes(value));
  return others.length > 0 ? others : values.filter((value) => !isNegated(text, value, noIsAnAnswer, topic));
}

const sameNumbers = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((value) => b.includes(value));

function readPrism(result: PrismResult | null | undefined, threshold = DEFAULT_PRISM_THRESHOLD): ReadonlySet<PrismLabel> {
  return new Set(PRISM_LABELS.filter((label) => (result?.[label] ?? 0) >= threshold));
}

const oneSide = (said: readonly YesNo[]): Side => {
  const sides = new Set(said);
  return sides.size > 1 ? "both" : (said[0] ?? null);
};

/** Code's yes or no and Prism's. When they disagree the answer counts as both, which never passes. */
function withPrism(code: Side, bare: boolean, prism: ReadonlySet<PrismLabel>): Side {
  if (bare && code !== null) return code;
  const labels = (["yes", "no"] as const).filter((label) => prism.has(label));
  return code === "both" ? code : oneSide(code === null ? labels : [code, ...labels]);
}

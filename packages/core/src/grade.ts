// Combines the evidence for one answer. The rule numbers are the rows of the table in docs/SPEC.md, section 4.
import type { AmountLang } from "./amounts";
import { matches, readAnswer } from "./grade/judge";
import { meantAmount, type Meant } from "./grade/meant";
import { readPhrases } from "./grade/phrases";
import { MAX_ANSWER_LENGTH, parseAnswer, type AnswerText } from "./grade/text";
import type { AmountQuestion, CheckVersion, Topic, Verdict, YesNo } from "./types";

export { readAsking } from "./grade/asking";
export { readGuess } from "./grade/guess";
export { askMeaning, type Meant, type MeaningAsked } from "./grade/meant";
export { MAX_ANSWER_LENGTH };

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
  readonly threshold?: number;
  /** What Prism says that each amount is, asked with `askMeaning`. Used only when code can't follow the answer. */
  readonly meant?: Meant | null;
}

export type Rule = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;

export interface GradeResult<K extends string = string> {
  readonly verdict: Verdict;
  readonly rule: Rule;
  /** The accepted amount that was said, or null. */
  readonly matchedAmount: number | null;
  /** The amount that makes the answer wrong, or null. It is null when a yes or a no is what's wrong. */
  readonly wrongAmount: number | null;
  /**
   * The script for a known mistake or a near miss. "just_amount" is in `commonScripts`: an amount was said but not
   * understood. Null means the verdict's usual reply.
   */
  readonly reply: K | "just_amount" | null;
}

type Side = YesNo | "both" | null;

/** Amounts were said, and code could not follow the words around them or heard a "yes" beside the right one. */
const NOT_FOLLOWED: ReadonlySet<Rule> = new Set<Rule>([3, 10, 15]);

export const isNotFollowed = ({ verdict, rule }: Pick<GradeResult, "verdict" | "rule">): boolean => verdict === "unclear" && NOT_FOLLOWED.has(rule);

export function grade<K extends string>(input: GradeInput<K>): GradeResult<K> {
  const own = gradeByWords(input);
  if (!input.meant || !isNotFollowed(own)) return own;
  // Rule 16
  const matchedAmount = meantAmount(input.question, input.original, input.lang, input.meant);
  return matchedAmount === null ? own : { verdict: "correct", rule: 16, matchedAmount, wrongAmount: null, reply: null };
}

function gradeByWords<K extends string>(input: GradeInput<K>): GradeResult<K> {
  const { question, version, isFollowUp } = input;
  const give = (verdict: Verdict, rule: Rule, more: Partial<GradeResult<K>> = {}): GradeResult<K> => ({
    verdict, rule, matchedAmount: null, wrongAmount: null, reply: null, ...more,
  });
  const askAmount = { reply: "just_amount" } as const;

  // Rule 1
  if (!/[\p{L}\p{N}]/u.test(input.original)) return give("unclear", 1);
  if (Math.max(input.original.length, input.english?.length ?? 0) > MAX_ANSWER_LENGTH) return give("unclear", 1);
  const texts = [parseAnswer(input.original, input.lang)];
  if (input.english != null) texts.push(parseAnswer(input.english, "en"));
  if (texts.some(({ unreadable }) => unreadable)) return give("unclear", 1, askAmount);

  // Rule 2
  const [said, saidInEnglish] = texts.map((text) => amountsSaid(text, question));
  if (saidInEnglish && !sameNumbers(said!, saidInEnglish)) return give("unclear", 2, askAmount);

  const check = "kind" in question ? question : null;
  const situation = check?.kind === "situation" ? check : null;
  const prism = readPrism(input.prism, input.threshold);
  const phrases = texts.map(readPhrases);
  const isQuestion = phrases.some(({ question }) => question);
  const readings = texts.map((text) => readAnswer(text, question));
  const understood = !isQuestion && readings.every((reading) => reading.understood);

  // Rule 3
  if (!understood && said!.length > 1) return give("unclear", 3, askAmount);

  const hasAmount = said!.length > 0;
  const bare = phrases.some(({ bareYesNo }) => bareYesNo);
  if (!hasAmount) {
    // Rules 4 to 6. A bare yes or no is clear to code, so Prism cannot turn it into something else.
    if (phrases.some(({ ack }) => ack) || (!bare && prism.has("ack_only"))) return give("ack_only", 4);
    if (phrases.some(({ dontKnow }) => dontKnow) || (!bare && prism.has("dont_know"))) return give("dont_know", 5);
    if (isQuestion || (!bare && prism.has("question"))) return give("question", 6);
  }

  const answers = readings.map(({ answer }) => answer);
  // Both texts must reach the same kind of answer, not only hold the same numbers.
  const matched = (amounts: readonly number[]) => answers.every((answer) => answer !== null && amounts.some((amount) => matches(question, answer, amount)));
  const answer = understood ? answers[0]! : null;
  const isAccepted = answer !== null && matched(question.acceptedAmounts);
  const isNearMiss = answer !== null && !isAccepted && matched(question.nearMissAmounts);
  const isWrongAmount = answer !== null && !isAccepted && !isNearMiss && answers.every((other) => other !== null);
  const mistake = question.knownMistakes.find((known) => answer !== null && matches(question, answer, known.amount))?.reply ?? null;
  const hasReason = !isQuestion && readings.every((reading) => reading.understood && reading.hasReason);
  // "Half of the remaining months, 1,500" gives another amount, so the reason cannot carry it.
  const reasonMatches = hasReason && answers.every((answer) => answer === null) && prism.has("reason_match") && !prism.has("off_topic") && version === "first";
  const expectedSide = sideOf(question.topic);
  const side = withPrism(oneSide([...phrases.flatMap(sidesIn), ...readings.flatMap(({ sides }) => [...sides])]), expectedSide, bare, prism);
  if (hasAmount && !understood) return give("unclear", 15, askAmount);

  if (!situation) {
    // "It covers it, 3,600" has the right number and the wrong idea.
    const wrongSide = expectedSide === "yes" ? "no" : "yes";
    const contradicts = expectedSide !== null && readings.some(({ sides }) => sides.has(wrongSide));
    if (contradicts && hasAmount) return give("unclear", 15, askAmount);
    if (isAccepted) return give("correct", 7, { matchedAmount: answer });
    if (isNearMiss) return give("unclear", 8, { reply: question.nearMissReply });
    if (isWrongAmount) return give("wrong", 9, { reply: mistake, wrongAmount: answer });
    // A follow-up whose fixture has a rubric takes the reason as well: "How much, or how is it worked out?"
    if (!check && isFollowUp && question.rubric !== null && reasonMatches && !contradicts) return give("correct", 13);
    return give("unclear", 15, hasAmount ? askAmount : {});
  }

  const expected = situation.expectedYesNo;
  const isRight = side !== null && side === expected;
  const isWrong = side !== null && !isRight;
  const reply = isNearMiss ? question.nearMissReply : null;
  if (isAccepted) return isWrong ? give("unclear", 10, askAmount) : give("correct", 12, { matchedAmount: answer });
  if (isWrongAmount) return give("wrong", 11, { reply: mistake, wrongAmount: answer });
  if (side === "both") return give("unclear", 15, hasAmount ? askAmount : {});
  const isSure = bare || (understood && (!hasReason || readings.some(({ saysCovered }) => saysCovered)));
  if (isWrong) return isSure ? give("wrong", 11) : give("unclear", 15);
  if (reasonMatches) return give("correct", 13);
  // On a retry Yaani has just said the near miss aloud, so it needs the missing part, not another try at hearing.
  if (isRight || hasReason || (version === "retry" && isNearMiss)) return give("follow_up", 14, { reply });
  return give("unclear", 15, { reply: reply ?? (hasAmount ? "just_amount" : null) });
}

/** The side a right answer takes, on amount steps too: the loan does not cover the fee, leaving early costs money. */
const sideOf = (topic: Topic): YesNo | null => (topic.kind === "exit_fee" ? "yes" : topic.kind === "course_fee" && topic.asksCover ? "no" : null);

/** The different rupee amounts, without those quoted from the question when another one is present. */
function amountsSaid(text: AnswerText, question: AmountQuestion): number[] {
  const values = [...new Set(text.amounts.map(({ value }) => value))];
  const others = values.filter((value) => !question.quotedAmounts.includes(value));
  return others.length > 0 ? others : values;
}

const sameNumbers = (a: readonly number[], b: readonly number[]): boolean =>
  a.length === b.length && a.every((value) => b.includes(value));

function readPrism(result: PrismResult | null | undefined, threshold = DEFAULT_PRISM_THRESHOLD): ReadonlySet<PrismLabel> {
  return new Set(PRISM_LABELS.filter((label) => (result?.[label] ?? 0) >= threshold));
}

const sidesIn = ({ yes, no }: { yes: boolean; no: boolean }): YesNo[] => [...(yes ? ["yes" as const] : []), ...(no ? ["no" as const] : [])];

const oneSide = (said: readonly YesNo[]): Side => {
  const sides = new Set(said);
  return sides.size > 1 ? "both" : (said[0] ?? null);
};

/**
 * Code's yes or no, checked against Prism's. When Prism hears another side the answer counts as both, which never
 * passes. A side that only Prism hears is not evidence for the person.
 */
function withPrism(code: Side, expected: YesNo | null, bare: boolean, prism: ReadonlySet<PrismLabel>): Side {
  if (bare && code !== null) return code;
  const heard = (["yes", "no"] as const).filter((label) => prism.has(label));
  return heard.some((label) => label !== (code ?? expected)) ? "both" : code;
}

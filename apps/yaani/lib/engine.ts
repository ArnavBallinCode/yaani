// Runs one session. Pure apart from Sarvam: it takes a document, a session and an answer and returns the next session.
import type { AmountQuestion, CheckLang, CheckStep, CheckVersion, DocId, Lang, Pointer, Step, Verdict } from "@yaani/core";
import { readAmounts } from "@yaani/core";
import {
  askMeaning, countVerdict, grade, isNotFollowed, NEW_POINT, readAsking, readGuess, resultHeadline,
  type CheckDoc, type GradeInput, type GradeResult, type PointCount, type PrismResult,
} from "@yaani/core/server";
import cueFile from "../audio/cues.json";
import { loanHints, soundsApproximate } from "./loan-hints";
import { effort } from "./effort.mjs";
import { isMoreCheck, linesFor, money } from "./lines";
import type { Sarvam } from "./sarvam";
import { slipsIn } from "./slips";
import type { Line, Result, View } from "./view";

export interface Session {
  readonly id: string;
  readonly siteKey: string;
  /** Set only at the start of an automated replay of the sample loan. */
  readonly sampleTest?: true;
  readonly docId: DocId;
  readonly lang: CheckLang;
  readonly createdAt: number;
  readonly turn: number;
  readonly stepIndex: number;
  readonly status: View["status"];
  readonly guess: number | null;
  readonly version: "first" | "retry";
  readonly isFollowUp: boolean;
  /** Prism failed or voice is paused, so questions ask for an amount that code can grade alone. */
  readonly amountsOnly: boolean;
  readonly counts: Readonly<Record<string, PointCount>>;
  /** Scripts said so far. Only these recordings are served. */
  readonly said: readonly string[];
  /** A spoken answer that looks wrong, waiting for "is that what you said?". */
  readonly pending: { readonly verdict: Verdict; readonly reply: string | null } | null;
  readonly shown: Shown;
  readonly completedAt: number | null;
  readonly tokenHash: string | null;
  readonly receiptId: string;
}

/** What the last turn showed. Nothing a person said is in here. */
interface Shown {
  readonly verdict: Verdict | null;
  readonly feedback: readonly string[];
  readonly prompt: string | null;
  readonly quotes: readonly string[];
  /** The amount read back, in rupees. */
  readonly readBack: number | null;
  /** The amount that made an answer wrong, in rupees. Only the reply to that answer needs it, so it's never saved. */
  readonly wrongAmount?: number;
}

export type Answer =
  | { readonly type: "continue" }
  | { readonly type: "confirm"; readonly yes: boolean }
  | {
      readonly type: "said";
      readonly original: string;
      readonly english: string | null;
      readonly spoken: boolean;
      /** The language to grade `original` in. */
      readonly lang: Lang;
    }
  /** Said in a newer language, and only its digits can be read safely. That is enough for a guess, which is never graded. */
  | { readonly type: "unsure"; readonly said: string };

/** Without `meanings`, an answer that code can't follow is asked for again. */
type Prism = Pick<Sarvam, "judge"> & Partial<Pick<Sarvam, "meanings">>;

const NOTHING: Shown = { verdict: null, feedback: [], prompt: null, quotes: [], readBack: null };
export const stepOf = ({ fixture }: CheckDoc, { stepIndex }: Pick<Session, "stepIndex">): Step => fixture.steps[stepIndex]!;

/** Timings from scripts/cues.mjs, by language and script. */
const cues: Readonly<Record<string, { readonly mouth: string; readonly at?: readonly number[] }>> = cueFile;
/** Every line that was recorded ahead of time has been timed too. */
export const isRecorded = (lang: CheckLang, key: string) => Object.hasOwn(cues, `${lang}/${key}`);

/** Letters a second, by the measure in `effort`. Taken from our own recordings of the samples. */
const PACE: Readonly<Record<Lang, number>> = { en: 15.2, hi: 12.7, mr: 13.3 };
/** The newer languages have only recorded lines, which were measured. This is for a line without a recording. */
const USUAL_PACE = 13;

export function lineFor(doc: CheckDoc, key: string, lang: CheckLang): Line {
  const lines = linesFor(doc, lang);
  const text = lines.script(key);
  const cue = cues[`${lang}/${key}`];
  const pointers = (doc.fixture.pointers as Partial<Record<string, readonly Pointer[]>>)[key] ?? [];
  // A line from the portal was never measured, so its pen moves at the pace that people usually hear.
  const guess = ({ at }: Pointer) => effort(text.slice(0, text.indexOf(lines.pen(at)))) / (isMoreCheck(lang) ? USUAL_PACE : PACE[lang]);
  const points = pointers.map((pointer, i) => ({ at: cue?.at?.[i] ?? guess(pointer), words: pointer.words, mark: pointer.mark, note: lines.pen(pointer.note) })).sort((a, b) => a.at - b.at);
  return { text, clip: key, mouth: cue?.mouth ?? "", points };
}

export function newSession(doc: CheckDoc, input: { id: string; receiptId: string; siteKey: string; docId: DocId; lang: CheckLang; amountsOnly: boolean; now: number }): Session {
  const { now, ...rest } = input;
  return enter(doc, {
    ...rest, createdAt: now, turn: 0, stepIndex: 0, status: "active", guess: null, version: "first", isFollowUp: false,
    counts: {}, said: [], pending: null, shown: NOTHING, completedAt: null, tokenHash: null,
  });
}

function versionOf(step: CheckStep, session: Pick<Session, "version">): CheckVersion {
  return step[session.version];
}

/** The question being asked now. */
function questionOf(step: CheckStep, session: Session): CheckVersion | AmountQuestion {
  const version = versionOf(step, session);
  if (session.isFollowUp) return version.followUp;
  return session.amountsOnly ? version.prismOutage : version;
}

const say = (session: Session, shown: Partial<Shown>): Session => {
  const next = { ...NOTHING, ...shown };
  const keys = [...next.feedback, ...(next.prompt ? [next.prompt] : [])];
  return { ...session, shown: next, said: [...new Set([...session.said, ...keys])] };
};

/** Shows the step the session has just reached. */
function enter(doc: CheckDoc, session: Session, shown: Partial<Shown> = {}): Session {
  const step = stepOf(doc, session);
  const quotes = "quotes" in step && step.kind !== "check" ? step.quotes.map(({ text }) => text) : [];
  switch (step.kind) {
    case "guess":
      return say(session, { ...shown, prompt: step.question });
    case "reveal":
      return say(session, { ...shown, prompt: isRightGuess(doc, session) ? step.right : step.wrong, quotes });
    case "explain":
      return say(session, { ...shown, prompt: step.script, quotes });
    case "check":
      return say(session, { ...shown, prompt: questionOf(step, session).question });
  }
}

export const isRightGuess = ({ fixture }: CheckDoc, session: Session) => resultHeadline(fixture, session.guess).case === "right";

function advance(doc: CheckDoc, session: Session, now: number, shown: Partial<Shown> = {}): Session {
  if (session.stepIndex === doc.fixture.steps.length - 1) return say({ ...session, status: "passed", completedAt: now }, shown);
  return enter(doc, { ...session, stepIndex: session.stepIndex + 1, version: "first", isFollowUp: false }, shown);
}

/** Applies a verdict: counts it, picks the reply and moves on, asks again or ends with a person. */
function apply(doc: CheckDoc, session: Session, step: CheckStep, verdict: Verdict, reply: string | null, now: number): Session {
  const count = countVerdict(session.counts[step.id] ?? NEW_POINT, verdict);
  const counted: Session = { ...session, pending: null, counts: { ...session.counts, [step.id]: count } };
  const quotes = step.quotes.map(({ text }) => text);
  if (count.status === "passed") return advance(doc, counted, now, { verdict, feedback: ["correct"] });
  if (count.status === "needs_help") {
    // Two people can end here: one who was wrong twice, and one we could not understand. Both get the answer and a person.
    return say({ ...counted, status: "needs_help", completedAt: now }, { verdict, feedback: [session.version === "retry" ? step.finalAnswer : step.reexplain, "needs_help"], quotes });
  }
  const again = { verdict, prompt: questionOf(step, counted).question };
  switch (verdict) {
    case "wrong":
    case "dont_know": {
      const retry: Session = { ...counted, version: "retry", isFollowUp: false };
      const feedback = verdict === "wrong" ? ["look", reply ?? step.reexplain] : ["dont_know", step.reexplain];
      return say(retry, { verdict, feedback, prompt: questionOf(step, retry).question, quotes });
    }
    case "follow_up": {
      const followUp: Session = { ...counted, isFollowUp: true };
      // A near-miss reply already ends in the question.
      return reply ? say(followUp, { verdict, prompt: reply }) : say(followUp, { verdict, prompt: questionOf(step, followUp).question });
    }
    case "ack_only":
      return say(counted, { ...again, feedback: ["ack_only"] });
    case "question":
      // The widget looks up the answer with `askInSession`, then asks this again.
      return say(counted, again);
    default: {
      // "Say just the amount" needs a number question. Reuse the recorded
      // version with the current course price, and grade only the shortfall.
      const version = versionOf(step, counted);
      if (reply === "just_amount" && version.topic.kind === "course_fee" && version.topic.asksCover &&
        !counted.isFollowUp && !counted.amountsOnly) {
        return say({ ...counted, isFollowUp: true }, {
          verdict, feedback: [reply], prompt: version.prismOutage.question,
        });
      }
      return reply && reply !== "just_amount" ? say(counted, { verdict, prompt: reply }) : say(counted, { ...again, feedback: [reply ?? "unclear"] });
    }
  }
}

/** Takes one answer. `callsAllowed` is false once the day's spending cap is reached. */
export async function respond(doc: CheckDoc, session: Session, answer: Answer, sarvam: Prism, callsAllowed: boolean, now: number): Promise<Session | "bad_request"> {
  if (session.status !== "active") return "bad_request";
  const step = stepOf(doc, session);
  const next = await take(doc, { ...session, amountsOnly: session.amountsOnly || !callsAllowed }, step, answer, sarvam, now);
  return next === "bad_request" ? next : { ...next, turn: session.turn + 1 };
}

async function take(doc: CheckDoc, session: Session, step: Step, answer: Answer, sarvam: Prism, now: number): Promise<Session | "bad_request"> {
  if (step.kind === "reveal" || step.kind === "explain") return answer.type === "continue" ? advance(doc, session, now) : "bad_request";
  if (answer.type === "continue") return "bad_request";

  if (step.kind === "guess") {
    if (answer.type === "unsure") return advance(doc, { ...session, guess: readGuess(answer.said, "en", null, step.quotedAmounts) }, now);
    if (answer.type !== "said") return "bad_request";
    if (!/[\p{L}\p{N}]/u.test(answer.original)) return say(session, { verdict: "unclear", feedback: ["unclear"], prompt: step.question });
    const asking = readAsking(answer.original, answer.lang, answer.english);
    if (asking) return say(session, { verdict: asking === "question" ? "question" : null, prompt: step.question });
    return advance(doc, { ...session, guess: readGuess(answer.original, answer.lang, answer.english, step.quotedAmounts) }, now);
  }

  if (session.pending) {
    if (answer.type !== "confirm") session = { ...session, pending: null };
    // "No, that's not what I said" is a problem with hearing, so it never counts as a wrong answer.
    else return answer.yes ? apply(doc, session, step, session.pending.verdict, session.pending.reply, now) : apply(doc, session, step, "unclear", "just_amount", now);
  }
  // Code always understands a bare amount, so that is what to ask for.
  if (answer.type === "unsure") return apply(doc, session, step, "unclear", "just_amount", now);
  if (answer.type !== "said") return "bad_request";

  const question = questionOf(step, session);
  if (readAsking(answer.original, answer.lang, answer.english) === "repeat") return say(session, { prompt: question.question });
  const input = { question, version: session.version, isFollowUp: session.isFollowUp, original: answer.original, lang: answer.lang };
  // A newer language reaches code as Sarvam's English, and meanings haven't been tested on that.
  const prism = isMoreCheck(session.lang) ? { judge: sarvam.judge } : sarvam;
  const { result, prismFailed } = await gradeSaid(doc, input, answer.english, session.amountsOnly ? null : prism);
  if (prismFailed) session = { ...session, amountsOnly: true };

  // The parser recognises approximate amounts. Before the site can unlock, require
  // an exact figure when the borrower describes the course shortfall or deposit.
  if (question.topic.kind === "course_fee" && question.topic.asksCover && result.verdict === "correct" &&
    result.matchedAmount !== null && !question.acceptedAmounts.includes(result.matchedAmount)) {
    if (session.isFollowUp || session.amountsOnly) return apply(doc, session, step, "unclear", "just_amount", now);
    return apply(doc, session, step, "follow_up", null, now);
  }

  const amount = readAmounts(answer.original, answer.lang).filter(({ unit }) => unit === "INR" || unit === "none").at(-1)?.value ?? null;
  if (result.verdict === "wrong" && answer.spoken && amount !== null) {
    return say({ ...session, pending: { verdict: result.verdict, reply: result.reply } }, { readBack: amount, wrongAmount: result.wrongAmount ?? undefined });
  }
  const next = apply(doc, session, step, result.verdict, result.reply, now);
  return result.verdict === "wrong" ? { ...next, shown: { ...next.shown, wrongAmount: result.wrongAmount ?? undefined } } : next;
}

/** What is saved until the next turn. We promise not to keep what somebody says, and that includes the amount in it. */
export const toSave = (session: Session): Session => ({ ...session, shown: { ...session.shown, wrongAmount: undefined } });

/** Grades one answer the way every check does: code first, then Prism where the meaning matters. At most one call. */
export async function gradeSaid(doc: CheckDoc, input: Omit<GradeInput, "english" | "prism">, english: string | null, sarvam: Prism | null): Promise<{ result: GradeResult; prism: PrismResult | null; prismFailed: boolean }> {
  const { question, original, lang } = input;
  const result = gradeBoth(input, english);
  // Code knows every amount but can't follow the words, so Prism says what each one is and code checks that.
  const asked = sarvam?.meanings && isNotFollowed(result) ? askMeaning(question, original, lang) : null;
  if (sarvam?.meanings && asked) {
    const meant = await sarvam.meanings(asked).catch(() => null);
    return { result: meant ? gradeBoth({ ...input, meant }, english) : result, prism: null, prismFailed: meant === null };
  }
  if (!sarvam || !needsPrism(question, result)) return { result, prism: null, prismFailed: false };
  const prism = await sarvam.judge({ question: linesFor(doc, lang as Lang).script(question.question), answer: original, rubric: question.rubric }).catch(() => null);
  return prism ? { result: gradeBoth({ ...input, prism }, english), prism, prismFailed: false } : { result, prism: null, prismFailed: true };
}

/**
 * The person's own words decide. The English of the same recording is a second hearing: it can stop a pass when it has
 * other amounts or says the opposite, but clumsy English ("another 1,000 will be required") does not cost a right answer.
 */
export function gradeBoth(input: Omit<GradeInput, "english">, english: string | null): GradeResult {
  const own = grade(input);
  if (english === null || own.verdict !== "correct") return own;
  const both = grade({ ...input, english });
  const isOpposite = grade({ ...input, original: english, lang: "en" }).verdict === "wrong";
  return both.rule === 2 || isOpposite ? { ...both, verdict: "unclear", reply: "just_amount" } : own;
}

/** Prism matters only for meaning. An answer that code already found wrong, or that is not an answer, does not need it. */
function needsPrism(question: AmountQuestion | CheckVersion, { verdict }: GradeResult): boolean {
  if (!("kind" in question) || question.kind !== "situation") return question.rubric !== null && verdict === "unclear";
  return verdict === "correct" || verdict === "follow_up" || verdict === "unclear";
}

export function viewOf(doc: CheckDoc, session: Session, heard: string | null = null): View {
  const { docId, lang, shown } = session;
  const { steps } = doc.fixture;
  const step = stepOf(doc, session);
  const lines = linesFor(doc, lang);
  const guessStep = steps.find((s) => s.kind === "guess");
  const guess = session.guess === null ? null : money(session.guess);
  const truth = guessStep ? money(guessStep.truth) : null;
  const line = (key: string) => lineFor(doc, key, lang);
  const readBack = shown.readBack === null ? null : {
    text: lines.readBack(shown.readBack),
    clip: null, mouth: "", points: [],
  };
  const isOver = session.status !== "active";
  const topic = !isOver && !session.pending && step.kind === "check" ? questionOf(step, session).topic : null;
  const hints = loanHints[lang];
  const shortfall = topic?.kind === "course_fee" && (session.isFollowUp || session.amountsOnly);
  const estimate = (topic?.kind === "course_fee" || topic?.kind === "late_charge") &&
    shown.feedback.includes("just_amount") && heard && soundsApproximate(heard);
  return {
    id: session.id, docId, lang, turn: session.turn, status: session.status,
    step: { id: step.id, kind: step.kind, label: lines.step(step.id), index: session.stepIndex, total: steps.length },
    verdict: shown.verdict, heard,
    slips: heard && (session.pending || shown.verdict === "wrong") ? slipsIn(heard, lang, shown.wrongAmount ?? null) : [],
    ...(shortfall && { shortfall: {
      course: hints.course, needed: money(topic.needed), deposit: hints.deposit, arrives: money(topic.arrives),
    } }),
    ...(estimate && { estimateHint: hints.estimate }),
    feedback: shown.feedback.map(line),
    prompt: readBack ?? (shown.prompt ? line(shown.prompt) : null),
    quotes: shown.quotes,
    ...(docId === "udaan-loan-v1" && topic && step.kind === "check" &&
      { checkClause: step.quotes[0]?.text }),
    understood: steps.flatMap((s) => (s.kind === "check" && session.counts[s.id]?.status === "passed" ? s.quotes.map(({ text }) => text) : [])),
    input: isOver ? "none" : session.pending ? "confirm" : step.kind === "guess" || step.kind === "check" ? "answer" : "continue",
    offerHelp: session.counts[step.id]?.offerHelp ?? false,
    reveal: step.kind === "reveal" && truth !== null ? { guess, truth, right: isRightGuess(doc, session) } : null,
    points: steps.filter((s) => s.kind === "check").map((s) => {
      const count = session.counts[s.id] ?? NEW_POINT;
      return { id: s.id, label: lines.step(s.id), status: count.status, tries: count.misses + (count.status === "passed" ? 1 : 0) };
    }),
    result: isOver ? resultOf(doc, session, guess, truth) : null,
  };
}

export function resultOf(doc: CheckDoc, { lang, guess: guessed }: Pick<Session, "lang" | "guess">, guess: string | null, truth: string | null): Result {
  const lines = linesFor(doc, lang);
  return {
    headline: lines.headline(guessed), guess, truth,
    facts: doc.shown.map((id) => {
      const { value, unit, quotes } = doc.fixture.facts[id]!;
      const text = unit === "rupees" ? money(value) : unit.startsWith("percent") ? `${value}%` : `${value} ${lines.unit(unit === "months" ? "months" : "days")}`;
      return { id, label: lines.fact(id), value: text, quote: quotes[0]!.text };
    }),
  };
}

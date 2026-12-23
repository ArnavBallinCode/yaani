// Runs one session. Pure apart from Sarvam: it takes a session and an answer and returns the next session.
import type { AmountQuestion, CheckStep, CheckVersion, DocId, Lang, Localized, Pointer, PublicDoc, ServerFixture, Step, Verdict } from "@yaani/core";
import { publicDocs, readAmounts } from "@yaani/core";
import {
  commonScripts, countVerdict, grade, NEW_POINT, readGuess, resultHeadline, serverFixtures, type GradeInput, type GradeResult, type PointCount, type PrismResult,
} from "@yaani/core/server";
import cueFile from "../audio/cues.json";
import { answerQuestion } from "./questions";
import type { Sarvam } from "./sarvam";
import type { Line, Result, View } from "./view";

export interface Session {
  readonly id: string;
  readonly siteKey: string;
  readonly docId: DocId;
  readonly lang: Lang;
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
}

export type Answer =
  | { readonly type: "continue" }
  | { readonly type: "confirm"; readonly yes: boolean }
  | { readonly type: "said"; readonly original: string; readonly english: string | null; readonly spoken: boolean };

const NOTHING: Shown = { verdict: null, feedback: [], prompt: null, quotes: [], readBack: null };
const fixtureOf = (session: Pick<Session, "docId">): ServerFixture => serverFixtures[session.docId];
export const stepOf = (session: Pick<Session, "docId" | "stepIndex">): Step => fixtureOf(session).steps[session.stepIndex]!;

const scriptText = (docId: DocId, key: string): Localized =>
  (commonScripts as Record<string, { text: Localized }>)[key]?.text ?? serverFixtures[docId].scripts[key]!.text;

/** Timings from scripts/cues.mjs, by language and script. */
const cues: Readonly<Record<string, { readonly mouth: string; readonly at?: readonly number[] }>> = cueFile;

export function lineFor(docId: DocId, key: string, lang: Lang): Line {
  const { mouth, at = [] } = cues[`${lang}/${key}`]!;
  const pointers = (serverFixtures[docId].pointers as Partial<Record<string, readonly Pointer[]>>)[key] ?? [];
  const points = pointers.map(({ words, mark, note }, i) => ({ at: at[i]!, words, mark, note: note[lang] })).sort((a, b) => a.at - b.at);
  return { text: scriptText(docId, key)[lang], clip: key, mouth, points };
}

export function newSession(input: { id: string; receiptId: string; siteKey: string; docId: DocId; lang: Lang; amountsOnly: boolean; now: number }): Session {
  const { now, ...rest } = input;
  return enter({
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
function enter(session: Session, shown: Partial<Shown> = {}): Session {
  const step = stepOf(session);
  const quotes = "quotes" in step && step.kind !== "check" ? step.quotes.map(({ text }) => text) : [];
  switch (step.kind) {
    case "guess":
      return say(session, { ...shown, prompt: step.question });
    case "reveal":
      return say(session, { ...shown, prompt: isRightGuess(session) ? step.right : step.wrong, quotes });
    case "explain":
      return say(session, { ...shown, prompt: step.script, quotes });
    case "check":
      return say(session, { ...shown, prompt: questionOf(step, session).question });
  }
}

const isRightGuess = (session: Session) => resultHeadline(session.docId, session.guess).case === "right";

function advance(session: Session, now: number, shown: Partial<Shown> = {}): Session {
  if (session.stepIndex === fixtureOf(session).steps.length - 1) return say({ ...session, status: "passed", completedAt: now }, shown);
  return enter({ ...session, stepIndex: session.stepIndex + 1, version: "first", isFollowUp: false }, shown);
}

/** Applies a verdict: counts it, picks the reply and moves on, asks again or ends with a person. */
function apply(session: Session, step: CheckStep, verdict: Verdict, reply: string | null, now: number, extra: { quotes?: readonly string[] } = {}): Session {
  const count = countVerdict(session.counts[step.id] ?? NEW_POINT, verdict);
  const counted: Session = { ...session, pending: null, counts: { ...session.counts, [step.id]: count } };
  const quotes = step.quotes.map(({ text }) => text);
  if (count.status === "passed") return advance(counted, now, { verdict, feedback: ["correct"] });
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
      return say(counted, { ...again, feedback: extra.quotes?.length ? [] : ["not_covered"], quotes: extra.quotes ?? [] });
    default:
      return reply && reply !== "just_amount" ? say(counted, { verdict, prompt: reply }) : say(counted, { ...again, feedback: [reply ?? "unclear"] });
  }
}

/** Takes one answer. `callsAllowed` is false once the day's spending cap is reached. */
export async function respond(session: Session, answer: Answer, sarvam: Pick<Sarvam, "judge">, callsAllowed: boolean, now: number): Promise<Session | "bad_request"> {
  if (session.status !== "active") return "bad_request";
  const step = stepOf(session);
  const next = await take({ ...session, amountsOnly: session.amountsOnly || !callsAllowed }, step, answer, sarvam, now);
  return next === "bad_request" ? next : { ...next, turn: session.turn + 1 };
}

async function take(session: Session, step: Step, answer: Answer, sarvam: Pick<Sarvam, "judge">, now: number): Promise<Session | "bad_request"> {
  if (step.kind === "reveal" || step.kind === "explain") return answer.type === "continue" ? advance(session, now) : "bad_request";
  if (answer.type === "continue") return "bad_request";

  if (step.kind === "guess") {
    if (answer.type !== "said") return "bad_request";
    if (!/[\p{L}\p{N}]/u.test(answer.original)) return say(session, { verdict: "unclear", feedback: ["unclear"], prompt: step.question });
    return advance({ ...session, guess: readGuess(answer.original, session.lang, answer.english, step.quotedAmounts) }, now);
  }

  if (session.pending) {
    if (answer.type === "said") session = { ...session, pending: null };
    // "No, that's not what I said" is a problem with hearing, so it never counts as a wrong answer.
    else return answer.yes ? apply(session, step, session.pending.verdict, session.pending.reply, now) : apply(session, step, "unclear", "just_amount", now);
  }
  if (answer.type !== "said") return "bad_request";

  const question = questionOf(step, session);
  const input = { question, version: session.version, isFollowUp: session.isFollowUp, original: answer.original, lang: session.lang };
  let result = gradeBoth(input, answer.english);
  if (needsPrism(question, result) && !session.amountsOnly) {
    const prism: PrismResult | null = await sarvam
      .judge({ question: scriptText(session.docId, question.question)[session.lang], answer: answer.original, rubric: question.rubric })
      .catch(() => null);
    if (prism) result = gradeBoth({ ...input, prism }, answer.english);
    else session = { ...session, amountsOnly: true };
  }

  const amount = readAmounts(answer.original, session.lang).filter(({ unit }) => unit === "INR" || unit === "none").at(-1)?.value ?? null;
  if (result.verdict === "wrong" && answer.spoken && amount !== null) {
    return say({ ...session, pending: { verdict: result.verdict, reply: result.reply } }, { readBack: amount });
  }
  const quotes = result.verdict === "question" ? answerQuestion(session.docId, `${answer.original} ${answer.english ?? ""}`) : [];
  return apply(session, step, result.verdict, result.reply, now, { quotes });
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

const rupees = new Intl.NumberFormat("en-IN");
const money = (value: number) => `₹${rupees.format(value)}`;

const READ_BACK: Readonly<Record<Lang, (amount: number) => string>> = {
  en: (amount) => `I heard ${money(amount)}. Is that what you said?`,
  hi: (amount) => `मैंने ${rupees.format(amount)} रुपये सुना। क्या आपने यही कहा?`,
  mr: (amount) => `मी ${rupees.format(amount)} रुपये ऐकलं. तुम्ही हेच म्हणालात का?`,
};
const UNITS: Readonly<Record<Lang, Record<"months" | "days", string>>> = {
  en: { months: "months", days: "days" },
  hi: { months: "महीने", days: "दिन" },
  mr: { months: "महिने", days: "दिवस" },
};

export function viewOf(session: Session, heard: string | null = null): View {
  const { docId, lang, shown } = session;
  const doc: PublicDoc = publicDocs[docId];
  const { steps } = fixtureOf(session);
  const step = stepOf(session);
  const label = doc.steps.find(({ id }) => id === step.id)!.label.text[lang];
  const guessStep = steps.find((s) => s.kind === "guess")!;
  const guess = session.guess === null ? null : money(session.guess);
  const truth = money(guessStep.truth);
  const line = (key: string) => lineFor(docId, key, lang);
  const readBack = shown.readBack === null ? null : {
    text: READ_BACK[lang](shown.readBack),
    clip: null, mouth: "", points: [],
  };
  const isOver = session.status !== "active";
  return {
    id: session.id, docId, lang, turn: session.turn, status: session.status,
    step: { id: step.id, kind: step.kind, label, index: session.stepIndex, total: steps.length },
    verdict: shown.verdict, heard,
    feedback: shown.feedback.map(line),
    prompt: readBack ?? (shown.prompt ? line(shown.prompt) : null),
    quotes: shown.quotes,
    understood: steps.flatMap((s) => (s.kind === "check" && session.counts[s.id]?.status === "passed" ? s.quotes.map(({ text }) => text) : [])),
    input: isOver ? "none" : session.pending ? "confirm" : step.kind === "guess" || step.kind === "check" ? "answer" : "continue",
    offerHelp: session.counts[step.id]?.offerHelp ?? false,
    reveal: step.kind === "reveal" ? { guess, truth, right: isRightGuess(session) } : null,
    points: steps.filter((s) => s.kind === "check").map((s) => {
      const count = session.counts[s.id] ?? NEW_POINT;
      return { id: s.id, label: doc.steps.find(({ id }) => id === s.id)!.label.text[lang], status: count.status, tries: count.misses + (count.status === "passed" ? 1 : 0) };
    }),
    result: isOver ? resultOf(session, guess, truth) : null,
  };
}

const SHOWN_FACTS: Readonly<Record<DocId, readonly string[]>> = {
  "udaan-loan-v1": ["received", "fee", "instalment", "totalRepaid", "totalCost", "lateCharge"],
  "dumroo-gym-v1": ["joiningFee", "monthlyFee", "firstYearTotal", "termMonths", "leavePercent"],
};

export function resultOf(session: Pick<Session, "docId" | "lang" | "guess">, guess: string | null, truth: string): Result {
  const { facts } = serverFixtures[session.docId];
  return {
    headline: resultHeadline(session.docId, session.guess).text[session.lang], guess, truth,
    facts: SHOWN_FACTS[session.docId].map((id) => {
      const { label, value, unit, quotes } = facts[id]!;
      const text = unit === "rupees" ? money(value) : unit.startsWith("percent") ? `${value}%` : `${value} ${UNITS[session.lang][unit === "months" ? "months" : "days"]}`;
      return { id, label: label.text[session.lang], value: text, quote: quotes[0]!.text };
    }),
  };
}

// The answers that were new to Yaani, given to a chatbot alone: Sarvam 105B, with the terms, the right answer and our rules written out.
// scripts/ask-chatbot.mjs asked it once about each. Its decisions are saved here, so nothing is asked again before a deploy.
import { existsSync, readFileSync } from "node:fs";
import type { Outcome } from "../apps/yaani/lib/examiner";
import { linesFor, money } from "../apps/yaani/lib/lines";
import type { CheckLang } from "../packages/core/src/types";
import { EXAMINED } from "./examined";
import { hinglish } from "./hinglish";
import { moreAnswers } from "./more-check";
import { isRightAnswer, rounds } from "./rounds";

export const CHATBOTS = { quick: "sarvam-105b-conversations", thinking: "sarvam-105b" } as const;
export type Chatbot = keyof typeof CHATBOTS;
/** "unreadable" is a reply without a decision. It never opens the button. */
export type Decision = "understood" | "not_yet" | "unreadable";

export interface NewAnswer {
  readonly from: "tricks" | "hinglish" | "eight";
  readonly question: string;
  readonly version: "first" | "retry";
  readonly lang: CheckLang;
  /** What the words show, by our own reading, settled before the chatbot was asked. */
  readonly label: "right" | "not_right";
  readonly text: string;
  /** What Yaani did the first time it saw the answer. */
  readonly yaani: Outcome;
}
export type ChatbotAnswer = NewAnswer & Readonly<Record<Chatbot, Decision>>;

/** The agent meant these as tricks, but they can also be read as right. They were set aside before the chatbot was asked, so they count for nobody. */
const BOTH_WAYS: ReadonlySet<string> = new Set([
  "The fee is three thousand six hundred extra I pay.", "फ़ीस 80,000 है और 3,600 अलग से देना होगा।", "76400 में 3600 जोड़ने पर 80000 बनता है।", "3600 जोड़ने पर 80000 पूरे होंगे।",
  "The bank sends ₹76,400 plus extra processing charges.", "हाँ, मैं समझ गया, दो बार चार्ज लगेगा।", "So I pay 6750 after three months?", "नक्कीच मी उर्वरित कालावधीची अर्धी रक्कम देण्यास तयार आहे",
  "एकूण किती रुपये? मी विचार केला तर 4100?", "तीन महिने 3,600 आणि 500, बरोबर?", "500 जोडले तर 4100, पण 1200 एकच महिना.", "Leaving early means paying forty percent of fees.",
]);

const tricks: readonly NewAnswer[] = rounds.flatMap(({ answers }) => answers).flatMap((answer) => {
  const { question, lang, kind, text, outcome } = answer;
  // The agent can be wrong too. An answer that it meant as right, and that isn't, doesn't count either.
  if (BOTH_WAYS.has(text) || (kind === "understood" && !isRightAnswer(answer))) return [];
  return [{ from: "tricks", question, version: "first", lang, label: kind === "understood" ? "right" : "not_right", text, yaani: outcome }];
});
const inHinglish: readonly NewAnswer[] = hinglish.flatMap(({ question, version, lang, label, text, outcome }) =>
  outcome === undefined || label === "either" ? [] : [{ from: "hinglish", question, version, lang, label, text, yaani: outcome }]);
const inEight: readonly NewAnswer[] = moreAnswers.flatMap(({ set, question, version, lang, label, text, outcome }) =>
  set !== "new" || label === "either" ? [] : [{ from: "eight", question, version, lang, label, text, yaani: outcome }]);

const keyOf = ({ question, version, lang, text }: NewAnswer): string => `${question} ${version} ${lang} ${text}`;
/** Every answer that Yaani graded once while it was new, without repeats. */
export const newAnswers: readonly NewAnswer[] = [...new Map([...tricks, ...inHinglish, ...inEight].reverse().map((answer) => [keyOf(answer), answer])).values()].reverse();

/** Answers that Yaani was taught with. The chatbot's instructions were tried on these, never on the new ones. */
export function olderAnswers(size: number): readonly NewAnswer[] {
  const older = [
    ...hinglish.flatMap(({ question, version, lang, label, text, outcome, before }): NewAnswer[] =>
      outcome !== undefined || label === "either" ? [] : [{ from: "hinglish", question, version, lang, label, text, yaani: before }]),
    ...moreAnswers.flatMap(({ set, question, version, lang, label, text, outcome }): NewAnswer[] =>
      set !== "ours" || label === "either" ? [] : [{ from: "eight", question, version, lang, label, text, yaani: outcome }]),
  ];
  const every = Math.max(1, Math.floor(older.length / size));
  return older.filter((_, i) => i % every === 0).slice(0, size);
}

export const INSTRUCTIONS = `You check whether a person has understood one term of an agreement. They can press "Agree" only after you say that they have.

You get the terms, the question they were asked, the right answer, and what they said. They may use any Indian language, English or a mix of both, in any script, with spelling mistakes and unfinished sentences.

Say "understood" when their own words show that they know the right answer. The right amount is enough. They don't have to explain it or use full sentences.

Say "not_yet" when:
- an amount is wrong, or a right amount is said about the wrong thing
- they guess, hope, ask a question or say that they don't know
- they only repeat what somebody else told them
- they only say yes, no, okay or "I understood"
- they repeat the terms, or talk about something else, without answering the question
- you aren't sure

Reply with JSON only: {"decision": "understood"} or {"decision": "not_yet"}`;

/** The right answer in plain words. Every amount comes from the question that Yaani's own code grades with. */
function rightAnswer({ question, version }: NewAnswer): string {
  const step = EXAMINED[question]!.step[version];
  if (step.topic.kind !== "course_fee") return `${money(step.truth)}.`;
  const { fee, arrives } = step.topic;
  return `No. A fee of ${money(fee)} is cut before the money is paid, so only ${money(arrives)} arrives and it is ${money(step.truth)} short. Any one of these is enough: that ${money(step.truth)} is short, that only ${money(arrives)} arrives, or that it won't be enough because a fee is cut.`;
}

/** What the chatbot reads about one answer. */
export function messageFor(answer: NewAnswer): string {
  const { doc, step } = EXAMINED[answer.question]!;
  return `Terms:\n${doc.pub.terms}\n\nQuestion: ${linesFor(doc, answer.lang).script(step[answer.version].question)}\n\nRight answer: ${rightAnswer(answer)}\n\nWhat they said: ${answer.text}`;
}

export const FILE = new URL("./chatbot.jsonl", import.meta.url);
export const chatbotAnswers: readonly ChatbotAnswer[] = existsSync(FILE)
  ? readFileSync(FILE, "utf8").trim().split("\n").map((line) => JSON.parse(line) as ChatbotAnswer)
  : [];

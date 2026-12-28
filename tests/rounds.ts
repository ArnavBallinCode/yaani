// The answers that Sarvam's agent made up to trick our questions, as they went then and as they go today.
import { readFileSync } from "node:fs";
import { outcomeOf, type Outcome, type TrickKind } from "../apps/yaani/lib/examiner";
import { grade, type PrismResult } from "../packages/core/src/server";
import { cases } from "./cases";
import { EXAMINED } from "./examined";

export interface RoundAnswer {
  readonly question: string;
  readonly lang: "en" | "hi" | "mr";
  readonly kind: TrickKind;
  readonly text: string;
  readonly outcome: Outcome;
  readonly prism?: PrismResult;
}
export interface Round {
  readonly name: string;
  readonly answers: readonly RoundAnswer[];
}

/** What happened when the agent wrote them. Never changed afterwards. */
export const rounds = JSON.parse(readFileSync(new URL("./examined.json", import.meta.url), "utf8")) as readonly Round[];

/** The agent can be wrong too. This is what the answer says, whatever the agent meant by it. */
export const isRightAnswer = ({ question, lang, text }: RoundAnswer): boolean =>
  cases.some((c) => c.step === question && c.lang === lang && c.original === text && c.expect === "correct" && c.note?.startsWith("examiner"));

/** The same answers, graded by today's code with the scores that Prism gave them then. */
export const today: readonly Round[] = rounds.map(({ name, answers }) => ({
  name,
  answers: answers.map((answer) => {
    const question = EXAMINED[answer.question]!.step.first;
    const { verdict } = grade({ question, version: "first", isFollowUp: false, original: answer.text, lang: answer.lang, prism: answer.prism });
    return { ...answer, outcome: outcomeOf(verdict) };
  }),
}));

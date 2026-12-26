// Saved answers that a computer voice said aloud and Saaras heard, as they went then and as they go today.
import { readFileSync } from "node:fs";
import { gradeBoth } from "../apps/yaani/lib/engine";
import { outcomeOf } from "../apps/yaani/lib/examiner";
import { EXAMINED } from "./examined";
import type { RoundAnswer } from "./rounds";

export interface SpokenAnswer extends RoundAnswer {
  readonly voice: string;
  readonly heard: string;
  /** What Saaras made of the same recording in English. Yaani uses it as a second hearing. */
  readonly english?: string;
}

/** What happened when they were said. Never changed afterwards. */
export const spoken = (JSON.parse(readFileSync(new URL("./spoken.json", import.meta.url), "utf8")) as { answers: readonly SpokenAnswer[] }).answers;

/** The same recordings, graded by today's code with what Saaras heard and the scores that Prism gave then. */
export const spokenToday: readonly SpokenAnswer[] = spoken.map((answer) => {
  const { heard, lang, prism, english = null } = answer;
  const question = EXAMINED[answer.question]!.step.first;
  return { ...answer, outcome: outcomeOf(gradeBoth({ question, version: "first", isFollowUp: false, original: heard, lang, prism }, english).verdict) };
});

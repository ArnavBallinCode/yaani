// Answers in the eight languages that Yaani puts into English first. Sarvam read each of them once, on 27 and 28 December 2026.
// Its replies are saved, so today's code grades every answer again before each deploy, without calling Sarvam.
import { readFileSync } from "node:fs";
import type { MoreCheckLang } from "../packages/core/src/types";
import type { GradeResult, PrismResult } from "../packages/core/src/server";
import { gradeSaid } from "../apps/yaani/lib/engine";
import { outcomeOf, type Outcome } from "../apps/yaani/lib/examiner";
import { inEnglish, readAlone } from "../apps/yaani/lib/in-english";
import { EXAMINED } from "./examined";

export interface MoreAnswer {
  /** "ours" was written while this was being built. A Sarvam model wrote "new", in three rounds that were graded once each. */
  readonly set: "ours" | "new";
  /** The round of a "new" answer. After each round Yaani was taught wording that it had missed. */
  readonly round?: 1 | 2 | 3;
  readonly lang: MoreCheckLang;
  readonly question: "loan.check1" | "loan.check2";
  readonly version: "first" | "retry";
  /** What the words show, by our own reading. "either" can be read both ways, so it isn't counted. */
  readonly label: "right" | "not_right" | "either";
  readonly text: string;
  /** The computer voice that said it, and what Saaras heard: in the language, and in English. */
  readonly voice?: string;
  readonly heard?: string;
  readonly second?: string;
  /** What Sarvam 105B made of it, how sure Prism was that it says the same, and what Prism thought it means. */
  readonly english?: string;
  readonly faithful?: number;
  readonly prism?: PrismResult;
  /** What happened that day. Never changed afterwards. */
  readonly outcome: Outcome;
}

/** What happened when they were graded. */
export const moreAnswers: readonly MoreAnswer[] = readFileSync(new URL("./more-check.jsonl", import.meta.url), "utf8")
  .trim().split("\n").map((line) => JSON.parse(line) as MoreAnswer);

/** What today's code makes of the answer, or null if it can't be read. `models` stands in for what Sarvam's models said about it. */
export async function resultToday(answer: MoreAnswer, models: Pick<MoreAnswer, "faithful" | "prism"> = answer): Promise<GradeResult | null> {
  const { lang, question, version, text, heard = text, second = null, english } = answer;
  const { faithful = 0, prism } = models;
  const { doc, step } = EXAMINED[question]!;
  const saved = {
    chat: async () => ({ english }),
    score: async () => ({ faithful }),
    judge: async () => prism ?? Promise.reject(new Error("Prism wasn't asked about this answer.")),
  };
  const read = readAlone(heard, lang) ?? (await inEnglish(saved, heard, lang));
  if (read === null) return null;
  const { result } = await gradeSaid(doc, { question: step[version], version, isFollowUp: false, original: read, lang: "en" }, second, saved);
  return result;
}

/** What happens to the answer in today's code. */
export async function outcomeToday(answer: MoreAnswer, models?: Pick<MoreAnswer, "faithful" | "prism">): Promise<Outcome> {
  const result = await resultToday(answer, models);
  return result ? outcomeOf(result.verdict) : "asks_again";
}

/** The same answers, graded by today's code with what Sarvam's models said then. */
export const moreToday: readonly MoreAnswer[] = await Promise.all(moreAnswers.map(async (answer) => ({ ...answer, outcome: await outcomeToday(answer) })));

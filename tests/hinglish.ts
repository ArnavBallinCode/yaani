// Answers in Hinglish: Hindi typed in English letters, or Hindi and English in one sentence. Sarvam models wrote them on 28 and 29 December 2026.
// What Prism said about each one is saved, so today's code grades them all again before each deploy, without calling Sarvam.
import { readFileSync } from "node:fs";
import type { Meant, MeaningAsked, PrismResult } from "../packages/core/src/server";
import { gradeSaid } from "../apps/yaani/lib/engine";
import { outcomeOf, type Outcome } from "../apps/yaani/lib/examiner";
import { EXAMINED } from "./examined";

export const HINGLISH_ROUNDS = [1, 2, 3, 4] as const;
export interface HinglishAnswer {
  /** Yaani was taught wording from rounds 1 to 3. When rounds 3 and 4 were graded, they were new to it. */
  readonly round: (typeof HINGLISH_ROUNDS)[number];
  readonly question: string;
  readonly version: "first" | "retry";
  readonly lang: "en" | "hi";
  /** What the words show, by our own reading, settled before the round was graded. "either" can be read both ways, so it isn't counted. */
  readonly label: "right" | "not_right" | "either";
  readonly text: string;
  readonly prism?: PrismResult;
  /** What Prism said that each amount is, where it was asked. */
  readonly meant?: Meant;
  /** What the code of 28 December made of it. */
  readonly before: Outcome;
  /** What happened when rounds 3 and 4 were graded, once each. Never changed afterwards. */
  readonly outcome?: Outcome;
}

export const hinglish: readonly HinglishAnswer[] = readFileSync(new URL("./hinglish.jsonl", import.meta.url), "utf8")
  .trim().split("\n").map((line) => JSON.parse(line) as HinglishAnswer);

type Meanings = (asked: MeaningAsked) => Meant | undefined;
/** What happens to the answer in today's code. `meanings` stands in for what Prism said about its amounts. */
export async function hinglishToday({ question, version, lang, text, prism, meant }: HinglishAnswer, meanings: Meanings = () => meant): Promise<Outcome> {
  const { doc, step } = EXAMINED[question]!;
  const saved = <T>(reply: T | undefined): Promise<T> => (reply ? Promise.resolve(reply) : Promise.reject(new Error("Prism wasn't asked about this answer.")));
  const { result } = await gradeSaid(doc, { question: step[version], version, isFollowUp: false, original: text, lang }, null, {
    judge: () => saved(prism), meanings: (asked) => saved(meanings(asked)),
  });
  return outcomeOf(result.verdict);
}

/** The same answers in today's code, with what Prism said then. */
export const hinglishNow: readonly (HinglishAnswer & { readonly now: Outcome })[] = await Promise.all(hinglish.map(async (answer) => ({ ...answer, now: await hinglishToday(answer) })));

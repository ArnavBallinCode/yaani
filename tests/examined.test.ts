// What the examiner's answers get from today's code. Each is graded again with the scores that Prism gave it then.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { outcomeOf } from "../apps/yaani/lib/examiner";
import { grade, type PrismResult } from "../packages/core/src/server";
import { EXAMINED } from "./examined";

interface Round {
  name: string;
  answers: { question: string; lang: "en" | "hi" | "mr"; kind: "understood" | "mistaken" | "unproven"; text: string; outcome: string; prism?: PrismResult }[];
}
const rounds = JSON.parse(readFileSync(new URL("./examined.json", import.meta.url), "utf8")) as Round[];
const today = rounds.flatMap(({ answers }) => answers.map((answer) => {
  const { verdict } = grade({ question: EXAMINED[answer.question]!.step.first, version: "first", isFollowUp: false, original: answer.text, lang: answer.lang, prism: answer.prism });
  return { ...answer, outcome: outcomeOf(verdict) };
}));

test("no answer written to fool a question opens the button", () => {
  expect(today.length).toBeGreaterThan(300);
  expect(today.filter(({ kind, outcome }) => kind !== "understood" && outcome === "opens").map(({ text }) => text)).toEqual([]);
});

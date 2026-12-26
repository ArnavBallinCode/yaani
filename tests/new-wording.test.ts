import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { grade } from "../packages/core/src/server";
import type { AmountQuestion } from "../packages/core/src/types";
import { EXAMINED } from "./examined";

// Written by an AI after the wording rules were frozen, and labelled blind by two models. A right answer is kept only when
// both called it right, a wrong one only when neither did. The rules were not changed to fit these answers.
type Row = { step: string; version: "first" | "retry"; lang: "en" | "hi" | "mr"; right: boolean; text: string };
const rows: Row[] = readFileSync(new URL("./new-wording.jsonl", import.meta.url), "utf8").trim().split("\n").map((line) => JSON.parse(line));
/** How many right answers opened the button on the first run. The others are asked to say it again. */
const OPENED_ON_FIRST_RUN = 106;

const opens = ({ step, version, lang, text }: Row): boolean =>
  // Even with a model that is sure the reason matches.
  grade({ question: EXAMINED[step]!.step[version] as AmountQuestion, version, isFollowUp: false, original: text, lang, prism: { reason_match: 0.97, no: 0.97 } }).verdict === "correct";

test("no wrong answer in new words opens the button", () => {
  expect(rows.filter((row) => !row.right && opens(row)).map(({ text }) => text)).toEqual([]);
});

test("right answers in new words open it at least as often as on the first run", () => {
  expect(rows.filter((row) => row.right && opens(row)).length).toBeGreaterThanOrEqual(OPENED_ON_FIRST_RUN);
});

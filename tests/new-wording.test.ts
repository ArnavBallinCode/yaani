import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { grade } from "../packages/core/src/server";
import type { AmountQuestion } from "../packages/core/src/types";
import { EXAMINED } from "./examined";

// Written by an AI after the wording rules were frozen, and labelled blind by two models. A right answer is kept only when
// both called it right, a wrong one only when neither did. The first run preceded further changes to the rules.
type Row = { step: string; version: "first" | "retry"; lang: "en" | "hi" | "mr"; right: boolean; text: string };
const rows: Row[] = readFileSync(new URL("./new-wording.jsonl", import.meta.url), "utf8").trim().split("\n").map((line) => JSON.parse(line));
// The original run accepted 106 of 250. The same replies form a regression set after revision.
const AFTER_RATE_EXPLANATIONS = 163;

const opens = ({ step, version, lang, text }: Row): boolean =>
  // Even with a model that is sure the reason matches.
  grade({ question: EXAMINED[step]!.step[version] as AmountQuestion, version, isFollowUp: false, original: text, lang, prism: { reason_match: 0.97, no: 0.97 } }).verdict === "correct";

test("no wrong answer in new words opens the button", () => {
  expect(rows.filter((row) => !row.right && opens(row)).map(({ text }) => text)).toEqual([]);
});

test("right answers keep the gains made after the original run", () => {
  expect(rows.filter((row) => row.right && opens(row)).length).toBeGreaterThanOrEqual(AFTER_RATE_EXPLANATIONS);
});

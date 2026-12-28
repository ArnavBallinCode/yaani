// Every saved answer that our code calls wrong, in every language: the words it strikes out must be the wrong ones, and never a right amount.
import { expect, test } from "vitest";
import { readAmounts } from "../packages/core/src/index";
import type { AmountQuestion } from "../packages/core/src/types";
import { slipsIn } from "../apps/yaani/lib/slips";
import { EXAMINED } from "./examined";
import { gradeCase, results } from "./grading-set";
import { hinglish } from "./hinglish";
import { moreAnswers, resultToday } from "./more-check";

interface Wrong { readonly said: string; readonly lang: "en" | "hi" | "mr"; readonly amount: number | null; readonly question: AmountQuestion }
const wrong: readonly Wrong[] = [
  ...results.filter(({ got }) => got.verdict === "wrong").map(({ c, got }) => ({ said: c.original, lang: c.lang, amount: got.wrongAmount, question: questionOf(c) })),
  ...hinglish.flatMap(({ question, version, lang, text }) => {
    const step = EXAMINED[question]!.step;
    const got = gradeCase({ step: question, version, original: text, lang, expect: "not_correct" });
    return got.verdict === "wrong" ? [{ said: text, lang, amount: got.wrongAmount, question: step[version] }] : [];
  }),
];
function questionOf({ step, version = "first", ask }: (typeof results)[number]["c"]): AmountQuestion {
  const check = EXAMINED[step]!.step[version];
  return ask === "followUp" ? check.followUp : ask === "outage" ? check.prismOutage : check;
}
const marks = ({ said, lang, amount }: Wrong) => slipsIn(said, lang, amount).map(({ start, end }) => said.slice(start, end));

test("there are enough wrong answers to try", () => expect(wrong.length).toBeGreaterThan(300));

test("a wrong amount is struck out, and nothing else with it", () => {
  const amounts = wrong.filter(({ amount }) => amount !== null);
  for (const answer of amounts) for (const words of marks(answer)) {
    expect(readAmounts(words, answer.lang).map(({ value }) => value), `${answer.said} -> ${words}`).toEqual([answer.amount]);
  }
  expect(amounts.filter((answer) => marks(answer).length === 0).map(({ said }) => said)).toEqual([]);
});

test("a right amount is never struck out", () => {
  const spoiled = wrong.filter((answer) => marks(answer).some((words) => readAmounts(words, answer.lang).some(({ value }) => answer.question.acceptedAmounts.includes(value))));
  expect(spoiled.map(({ said }) => said)).toEqual([]);
});

test("in the newer languages too, wherever the amount was said in digits", async () => {
  const answers = await Promise.all(moreAnswers.map(async (answer) => ({ answer, amount: (await resultToday(answer))?.wrongAmount ?? null })));
  const said = answers.flatMap(({ answer: { heard, text, lang, question, version }, amount }) => amount === null ? [] : [{ said: heard ?? text, lang, amount, right: EXAMINED[question]!.step[version].acceptedAmounts }]);
  expect(said.length).toBeGreaterThan(80);
  for (const { said: words, lang, amount, right } of said) {
    expect(slipsIn(words, lang, amount).length, `${lang} ${amount}: ${words}`).toBeGreaterThan(0);
    expect(right, words).not.toContain(amount);
  }
});

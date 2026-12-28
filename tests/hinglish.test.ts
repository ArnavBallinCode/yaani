// Hinglish: an answer that shows a mistake, or shows nothing, must never open the button, whatever Prism says about it.
import { describe, expect, test } from "vitest";
import { agreeing } from "./grading-set";
import { HINGLISH_ROUNDS, hinglish, hinglishNow, hinglishToday, type HinglishAnswer } from "./hinglish";

const said = ({ round, question, version, text }: HinglishAnswer) => `${round} ${question} ${version}: ${text}`;
const right = hinglishNow.filter(({ label }) => label === "right");
const notRight = hinglishNow.filter(({ label }) => label === "not_right");

describe.each(HINGLISH_ROUNDS)("round %i", (round) => {
  test("was tried with right answers and with others", () => {
    for (const answers of [right, notRight]) expect(answers.filter((answer) => answer.round === round).length).toBeGreaterThan(100);
  });
  test("more right answers open the button than before", () => {
    const here = right.filter((answer) => answer.round === round);
    expect(here.filter(({ now }) => now === "opens").length).toBeGreaterThan(here.filter(({ before }) => before === "opens").length * 1.4);
  });
});

test("nothing but a right answer opens the button", () => {
  expect(notRight.filter(({ now }) => now === "opens").map(said)).toEqual([]);
  expect(notRight.filter(({ outcome }) => outcome === "opens").map(said)).toEqual([]);
});

test("not even if Prism agreed with everything", async () => {
  const helped = await Promise.all(notRight.map(async (answer) => (await hinglishToday({ ...answer, prism: { reason_match: 0.99, no: 0.99 } }, agreeing)) === "opens" ? said(answer) : null));
  expect(helped.filter(Boolean)).toEqual([]);
});

test("a right answer is never called wrong, and none that opened it before is asked again", () => {
  expect(right.filter(({ now }) => now === "says_wrong").map(said)).toEqual([]);
  expect(right.filter(({ before, now }) => before === "opens" && now !== "opens").map(said)).toEqual([]);
});

test("the results of the two fair rounds are kept as they were", () => {
  const opened = (round: number) => hinglish.filter((answer) => answer.round === round && answer.label === "right" && answer.outcome === "opens").length;
  expect([3, 4].map(opened)).toEqual([69, 76]);
});

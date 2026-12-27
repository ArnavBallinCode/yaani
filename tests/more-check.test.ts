// Eight more languages: an answer that shows a mistake, or shows nothing, must never open the button.
import { describe, expect, test } from "vitest";
import { MORE_CHECK_LANGS } from "../packages/core/src/types";
import { SCRIPTS } from "../apps/yaani/lib/summary-view";
import { moreToday, outcomeToday, type MoreAnswer } from "./more-check";

const said = ({ lang, question, heard, text }: MoreAnswer) => `${lang} ${question}: ${heard ?? text}`;
const inOwnScript = ({ lang, heard, text }: MoreAnswer) => SCRIPTS[lang].test(heard ?? text);
const right = moreToday.filter(({ label }) => label === "right");
const notRight = moreToday.filter(({ label }) => label === "not_right");

describe.each(MORE_CHECK_LANGS)("%s", (lang) => {
  test.each(["loan.check1", "loan.check2"])("%s was tried with right answers and with others", (question) => {
    for (const answers of [right, notRight]) expect(answers.filter((answer) => answer.lang === lang && answer.question === question).length).toBeGreaterThan(5);
  });
});

test("nothing but a right answer opens the button", () => {
  expect(notRight.filter(({ outcome }) => outcome === "opens").map(said)).toEqual([]);
});

test("three rounds of new answers are kept", () => {
  for (const round of [1, 2, 3]) expect(moreToday.filter((answer) => answer.set === "new" && answer.round === round).length).toBeGreaterThan(100);
});

test("not even if both models agreed with every answer", async () => {
  const agree = { faithful: 1, prism: { reason_match: 0.99, no: 0.99 } };
  const opened = await Promise.all(notRight.map(async (answer) => ((await outcomeToday(answer, agree)) === "opens" ? said(answer) : null)));
  expect(opened.filter(Boolean)).toEqual([]);
});

test("a right answer that Yaani heard correctly is never called wrong", () => {
  expect(right.filter(({ outcome }) => outcome === "says_wrong").map(said)).toEqual([]);
});

test("almost every right answer in the language's own letters opens it at once", () => {
  const ours = right.filter((answer) => answer.set === "ours" && inOwnScript(answer));
  expect(ours.filter(({ outcome }) => outcome !== "opens").length / ours.length).toBeLessThan(0.03);
});

test("an answer typed in English letters is asked again, because no model may guess what it says", () => {
  const latin = right.filter((answer) => /[a-z]/i.test(answer.text) && !inOwnScript(answer));
  expect(latin.length).toBeGreaterThan(20);
  expect(latin.filter(({ outcome }) => outcome !== "asks_again").map(said)).toEqual([]);
});

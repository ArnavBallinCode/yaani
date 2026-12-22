import { describe, expect, test } from "vitest";
import { grade, readGuess, type GradeInput } from "./grade";
import * as browser from "./index";
import { gymFixture, loanFixture } from "./server";
import type { CheckStep, Step } from "./types";

const check = (steps: readonly Step[], id: string) => steps.find((s): s is CheckStep => s.kind === "check" && s.id === id)!;
const loan1 = check(loanFixture.steps, "check1");
const loan2 = check(loanFixture.steps, "check2");
const gym = check(gymFixture.steps, "check1");

/** Grades an English answer to the first version, unless `more` says otherwise. */
const run = (question: GradeInput["question"], original: string, more: Partial<GradeInput> = {}) =>
  grade({ question, version: "first", isFollowUp: false, original, lang: "en", ...more });
const sure = { reason_match: 0.95 };

describe("one test per rule", () => {
  test("1: nothing said, or nothing readable", () => {
    for (const text of ["", "  ", "... ?"]) expect(run(loan1.first, text)).toMatchObject({ verdict: "unclear", rule: 1 });
  });
  test("2: the two texts disagree", () => {
    expect(run(loan2.first, "1000", { english: "1500" })).toMatchObject({ verdict: "unclear", rule: 2 });
    expect(run(loan2.first, "1000", { english: "a lot" })).toMatchObject({ verdict: "unclear", rule: 2 });
    expect(run(loan2.first, "bahut", { lang: "hi", english: "1000" })).toMatchObject({ verdict: "unclear", rule: 2 });
  });
  test("3: several amounts", () => {
    expect(run(loan2.first, "500 or 1,000")).toMatchObject({ verdict: "unclear", rule: 3, needs105b: false });
    expect(run(loan2.first, "500, no, 1,000")).toMatchObject({ verdict: "unclear", rule: 3, needs105b: true });
  });
  test("3: several accepted amounts pass with Prism's reason, on the first situation only", () => {
    const text = "3,600 is cut, so 76,400 comes";
    const prism = { reason_match: 0.85 };
    expect(run(loan1.first, text, { prism })).toMatchObject({ verdict: "correct", rule: 3 });
    expect(run(loan1.first, text).verdict).toBe("unclear");
    expect(run(loan1.first, text, { prism: { reason_match: 0.84 } }).verdict).toBe("unclear");
    expect(run(loan1.first, text, { prism: { ...prism, yes: 0.9 } }).verdict).toBe("unclear");
    expect(run(loan1.first, `Yes, ${text}`, { prism }).verdict).toBe("unclear");
    expect(run(loan1.first, `${text}, not 5,000`, { prism }).verdict).toBe("unclear");
    expect(run(loan1.first, "3,600 cut or 76,400 comes", { prism }).verdict).toBe("unclear");
    expect(run(loan1.first, "the fee is not 3,600, 76,400 comes", { prism }).verdict).toBe("unclear");
    expect(run(loan1.first, "3,600 comes, 76,400 is cut", { prism }).verdict).toBe("unclear");
    expect(run(loan1.first.followUp, text, { prism, isFollowUp: true }).verdict).toBe("unclear");
    expect(run(loan1.first.prismOutage, text, { prism }).verdict).toBe("unclear");
    expect(run(loan1.retry, "1,600 short, 76,400 comes", { prism, version: "retry" }).verdict).toBe("unclear");
  });
  test("4: ack_only, even with yes in front", () => {
    expect(run(loan1.first, "Yes, I understood")).toMatchObject({ verdict: "ack_only", rule: 4 });
  });
  test("5: dont_know", () => {
    expect(run(loan1.first, "I don't know")).toMatchObject({ verdict: "dont_know", rule: 5 });
  });
  test("6: question", () => {
    expect(run(loan1.first, "What fee is that?")).toMatchObject({ verdict: "question", rule: 6 });
  });
  test("7: amount step, right", () => {
    expect(run(loan2.first, "1,000")).toMatchObject({ verdict: "correct", rule: 7, matchedAmount: 1000 });
  });
  test("8: amount step, near miss", () => {
    expect(run(loan1.first.followUp, "76,400", { isFollowUp: true })).toMatchObject({
      verdict: "unclear", rule: 8, reply: "loan.check1_near_miss",
    });
  });
  test("9: amount step, any other amount", () => {
    expect(run(loan2.first, "700")).toMatchObject({ verdict: "wrong", rule: 9, reply: null });
  });
  test("10: wrong yes/no with a matching amount", () => {
    expect(run(loan1.first, "Yes, 76,400 comes")).toMatchObject({ verdict: "unclear", rule: 10 });
  });
  test("11: conflicting amount, or wrong yes/no", () => {
    expect(run(loan1.first, "No, 9,000 short")).toMatchObject({ verdict: "wrong", rule: 11 });
    expect(run(loan1.first, "yes")).toMatchObject({ verdict: "wrong", rule: 11 });
  });
  test("12: matching amount with the right yes/no or none", () => {
    expect(run(loan1.first, "No, 3,600 short")).toMatchObject({ verdict: "correct", rule: 12, matchedAmount: 3600 });
    expect(run(loan1.first, "76,400 will come")).toMatchObject({ verdict: "correct", rule: 12, matchedAmount: 76400 });
  });
  test("13: matching reason, first version only", () => {
    expect(run(loan1.first, "The fee is taken out first", { prism: sure })).toMatchObject({ verdict: "correct", rule: 13 });
    expect(run(loan1.retry, "The fee is taken out first", { prism: sure, version: "retry" })).toMatchObject({ verdict: "follow_up", rule: 14 });
  });
  test("14: right yes/no with no matching amount", () => {
    expect(run(loan1.first, "no")).toMatchObject({ verdict: "follow_up", rule: 14 });
    expect(run(loan1.retry, "76,400", { version: "retry" })).toMatchObject({ verdict: "follow_up", rule: 14 });
  });
  test("15: anything else", () => {
    expect(run(loan1.first, "mangoes are sweet")).toMatchObject({ verdict: "unclear", rule: 15 });
  });
});

describe("examples from the spec", () => {
  test("2% accepts 76 thousand for 76,400 and never 80,000 or 500 for 1,000", () => {
    expect(run(loan1.first, "about 76 thousand").verdict).toBe("correct");
    expect(run(loan1.first, "80,000").verdict).toBe("wrong");
    expect(run(loan2.first, "500").verdict).toBe("wrong");
  });
  test.each([
    [loan1.first, "80,000", "loan.check1_mistake_full_amount"],
    [loan2.first, "500", "loan.check2_mistake_one_charge"],
    [loan2.first, "10,516", "loan.check2_mistake_instalments"],
  ])("known mistakes get their own reply", (question, text, reply) => {
    expect(run(question, text)).toMatchObject({ verdict: "wrong", reply });
  });
  test("the gym follow-up takes the amount or the rule", () => {
    const more = { isFollowUp: true, prism: sure };
    expect(run(gym.first.followUp, "half of the remaining months", more)).toMatchObject({ verdict: "correct", rule: 13 });
    expect(run(gym.first.followUp, "6,750", { isFollowUp: true })).toMatchObject({ verdict: "correct", rule: 7 });
  });
});

describe("numbers that could not be read", () => {
  test.each([
    ["xyz hazaar", "hi"],
    ["1000 ya xyz hazaar", "hi"],
    ["1,000 for a few thousand", "en"],
    ["yes I understood, blorty lakh", "en"],
  ] as const)("%s", (text, lang) => {
    expect(run(loan2.first, text, { lang })).toMatchObject({ verdict: "unclear", doubt: "unreadable_number" });
  });
  test("in the English only", () => {
    expect(run(loan2.first, "1000", { english: "1000 or some thousand" })).toMatchObject({ verdict: "unclear", doubt: "unreadable_number" });
  });
  test("Hindi number words typed under English", () => {
    expect(run(loan2.first, "paanch sau ya 1000").verdict).toBe("unclear");
  });
});

describe("Prism", () => {
  test("labels under the threshold are dropped", () => {
    const text = "The fee is taken out first";
    expect(run(loan1.first, text, { prism: { reason_match: 0.84 } }).verdict).toBe("unclear");
    expect(run(loan1.first, text, { prism: { reason_match: 0.84 }, threshold: 0.8 }).verdict).toBe("correct");
    expect(run(loan1.first, text, { prism: { reason_match: 0.95, yes: 0.5 } }).verdict).toBe("correct");
  });
  test("disagreeing with code never passes", () => {
    const text = "Yes, it covers it after the fee";
    expect(run(loan1.first, text, { prism: { ...sure, no: 0.99 } }).verdict).toBe("unclear");
    expect(run(loan1.first, "No, 3,600 short", { prism: { yes: 0.99 } }).verdict).toBe("unclear");
    expect(run(loan2.first, "500", { prism: sure }).verdict).toBe("wrong");
    expect(run(loan1.first, "The fee is taken out first", { prism: { ...sure, off_topic: 0.95 } }).verdict).toBe("unclear");
  });
});

describe("105B pick", () => {
  const text = "500, no, 1,000";
  test.each([[1000, "correct"], [500, "unclear"], [1010, "unclear"], [null, "unclear"]] as const)("%s", (pick, verdict) => {
    expect(run(loan2.first, text, { pick })).toMatchObject({ verdict, needs105b: false });
  });
  test("is ignored without a clear correction, or when the last amount is denied", () => {
    expect(run(loan2.first, "500 or 1,000", { pick: 1000 }).verdict).toBe("unclear");
    expect(run(loan2.first, "500, no, 1,000 is wrong", { pick: 1000 }).verdict).toBe("unclear");
  });
  test("the correction's no is not an answer", () => {
    expect(run(gym.first, "Yes, 13,500, sorry, 6,750", { pick: 6750 }).verdict).toBe("correct");
    expect(run(gym.first, "500, no, 6,750", { pick: 6750 }).verdict).toBe("correct");
  });
});

describe("readGuess", () => {
  test.each([
    ["80,000", 80000],
    ["I think 75 thousand", 75000],
    ["not 80,000, maybe 70,000", 70000],
    ["70,000 or 75,000", null],
    ["not 80,000", null],
    ["18 months", null],
    ["some thousand", null],
    ["no idea", null],
  ])("%s", (text, guess) => expect(readGuess(text, "en", null, [80000])).toBe(guess));
  test("both texts must agree", () => {
    expect(readGuess("अस्सी हज़ार", "hi", "80,000")).toBe(80000);
    expect(readGuess("अस्सी हज़ार", "hi", "18,000")).toBeNull();
  });
});

test("the browser entry exports no truths and no grading", () => {
  expect(Object.keys(browser).sort()).toEqual(["LANGS", "publicDocs", "publicLabels", "readAmounts"]);
});

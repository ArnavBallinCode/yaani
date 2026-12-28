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
    expect(run(loan2.first, "500 or 1,000")).toMatchObject({ verdict: "unclear", rule: 3, reply: "just_amount" });
    expect(run(loan2.first, "500, no, 1,000")).toMatchObject({ verdict: "unclear", rule: 3, reply: "just_amount" });
  });
  test("3: several amounts pass when each is in its true role", () => {
    const text = "3,600 is cut, so 76,400 comes";
    expect(run(loan1.first, text)).toMatchObject({ verdict: "correct", rule: 12 });
    expect(run(loan1.first, `Yes, ${text}`).verdict).toBe("unclear");
    expect(run(loan1.first, "3,600 comes, 76,400 is cut", { prism: sure })).toMatchObject({ verdict: "unclear", rule: 3 });
    expect(run(loan1.first, "3,600 cut or 76,400 comes", { prism: sure }).verdict).toBe("unclear");
    expect(run(loan1.retry, "76,400 comes, so 1,600 short", { version: "retry" }).verdict).toBe("correct");
    expect(run(loan1.retry, "3,600 is cut, 76,400 comes", { version: "retry" }).verdict).toBe("follow_up");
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
    expect(run(loan2.first, "1,000")).toMatchObject({ verdict: "correct", rule: 7, matchedAmount: 1000, wrongAmount: null });
  });
  test("8: amount step, near miss", () => {
    expect(run(loan1.first.followUp, "76,400", { isFollowUp: true })).toMatchObject({
      verdict: "unclear", rule: 8, reply: "loan.check1_near_miss",
    });
  });
  test("9: amount step, any other amount", () => {
    expect(run(loan2.first, "700")).toMatchObject({ verdict: "wrong", rule: 9, reply: null, wrongAmount: 700 });
  });
  test("10: wrong yes/no with a matching amount", () => {
    expect(run(loan1.first, "Yes, 76,400 comes")).toMatchObject({ verdict: "unclear", rule: 10 });
  });
  test("11: conflicting amount, or wrong yes/no", () => {
    expect(run(loan1.first, "No, 9,000 short")).toMatchObject({ verdict: "wrong", rule: 11, wrongAmount: 9000 });
    // Here the "yes" is what's wrong, not an amount.
    expect(run(loan1.first, "yes")).toMatchObject({ verdict: "wrong", rule: 11, wrongAmount: null });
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
  test("the amount that arrives must be within 500 rupees", () => {
    for (const near of ["75,900", "76,000", "76,900"]) {
      expect(run(loan1.first, `No, ${near} will come`).verdict).toBe("correct");
      expect(run(loan1.retry, `No, ${near} will come`, { version: "retry" }).verdict).toBe("follow_up");
    }
    for (const far of ["75,000", "75,899", "76,901", "77,900"]) {
      expect(run(loan1.first, `No, ${far} will come`)).toMatchObject({ verdict: "wrong", rule: 11 });
      expect(run(loan1.first, far)).toMatchObject({ verdict: "wrong", rule: 11 });
    }
  });
  test("a differing yes/no from Prism stops a situation step, not a follow-up", () => {
    const prism = { ...sure, yes: 0.99 };
    expect(run(loan1.first, "3,600 short", { prism }).verdict).toBe("unclear");
    expect(run(loan1.first.followUp, "3,600 short", { prism, isFollowUp: true }).verdict).toBe("correct");
    expect(run(gym.first.followUp, "half of the remaining months", { prism: { ...sure, no: 0.99 }, isFollowUp: true }).verdict).toBe("correct");
  });
  test.each([
    [loan1.first, "The course fee is 3,600"], [loan1.first, "कोर्स की फीस 3,600 है"], [loan1.first, "No 3,600 more is needed"],
    [loan1.first, "No 3,600 have to be added"], [loan1.first, "फीस नहीं होगी, 3,600 कम पड़ेंगे"], [loan1.first, "They will cut brother 3,600"],
    [loan2.first, "I will pay sir 1,000"], [gym.first, "The full fee is 6,750"], [gym.first, "The fee for the 9 remaining months is 6,750"],
    [gym.first, "The full amount is 6,750"],
  ])("a right number with another meaning is not understood", (question, text) => {
    expect(run(question, text, { prism: sure }).verdict).toBe("unclear");
  });
  test('"I know" after "no" is not "I don\'t know"', () => {
    for (const text of ["नहीं मुझे पता है नहीं भरेगी", "nahi mujhe pata hai fees kategi", "नहीं समझ गया पैसे कम आएंगे", "No, I know it won't"])
      expect(run(loan1.first, text, { lang: "hi" }).verdict).toBe("follow_up");
    for (const text of ["मुझे नहीं पता", "नहीं पता है", "nahi samajh aaya", "नहीं समझा"]) expect(run(loan1.first, text, { lang: "hi" }).verdict).toBe("dont_know");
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
    expect(run(loan2.first, text, { lang })).toMatchObject({ verdict: "unclear", rule: 1, reply: "just_amount" });
  });
  test("in the English only", () => {
    expect(run(loan2.first, "1000", { english: "1000 or some thousand" })).toMatchObject({ verdict: "unclear", rule: 1, reply: "just_amount" });
  });
  test("Hindi number words typed under English", () => {
    expect(run(loan2.first, "paanch sau ya 1000").verdict).toBe("unclear");
  });
});

describe("a bare amount always passes, because that is what Yaani asks for next", () => {
  const forms: [GradeInput["question"], string[]][] = [
    [loan1.first, ["3600", "₹3,600", "Rs. 3,600/-", "3.6k", "३६००", "three thousand six hundred rupees", "छत्तीस सौ रुपये", "तीन हज़ार छह सौ", "teen hazaar chhe sau", "76,400"]],
    [loan1.first.followUp, ["3600", "छत्तीस सौ", "chhattis sau rupaye"]],
    [loan1.retry, ["1,600", "सोलह सौ", "solah sau", "sixteen hundred"]],
    [loan2.first, ["1000", "₹1000", "1k", "a thousand", "one thousand rupees", "हज़ार", "एक हज़ार रुपये", "ek hazaar", "१०००"]],
    [loan2.retry, ["1,500", "डेढ़ हज़ार", "dedh hazaar", "fifteen hundred", "एक हज़ार पाँच सौ"]],
    [gym.first, ["6,750", "पौने सात हज़ार", "छह हज़ार सात सौ पचास", "six thousand seven hundred and fifty rupees"]],
    [gym.retry.prismOutage, ["4500", "4.5k", "साढ़े चार हज़ार", "sadhe chaar hazaar"]],
  ];
  test.each(forms.flatMap(([question, texts]) => texts.map((text) => [text, question] as const)))("%s", (text, question) => {
    for (const lang of ["en", "hi"] as const) expect(run(question, text, { lang }).verdict).toBe("correct");
  });
});

describe("every form of the right amount passes on every question", () => {
  const words: Record<number, string[]> = {
    3600: ["three thousand six hundred", "तीन हज़ार छह सौ", "छत्तीस सौ", "teen hazaar chhe sau", "३६००"],
    1600: ["one thousand six hundred", "sixteen hundred", "सोलह सौ", "ek hazaar chhe sau", "१६००"],
    1000: ["one thousand", "a thousand", "एक हज़ार", "ek hazaar", "१०००"],
    1500: ["fifteen hundred", "डेढ़ हज़ार", "पंद्रह सौ", "dedh hazaar", "१५००"],
    6750: ["six thousand seven hundred and fifty", "छह हज़ार सात सौ पचास", "पौने सात हज़ार", "chhe hazaar saat sau pachaas", "६७५०"],
    4500: ["four thousand five hundred", "साढ़े चार हज़ार", "sadhe chaar hazaar", "४५००"],
  };
  const questions = [loan1, loan2, gym].flatMap(({ first, retry }) => [
    { version: "first" as const, check: first }, { version: "retry" as const, check: retry },
  ]);
  test.each(questions.map(({ check, version }) => [check.truth, version, check] as const))("%i, %s", (truth, version, check) => {
    const comma = truth.toLocaleString("en-IN");
    const forms = [`${truth}`, comma, `₹${comma}`, `Rs. ${comma}/-`, `${truth / 1000}k`, `${comma}.`, ...words[truth]!];
    const failed = [check, check.followUp, check.prismOutage].flatMap((question) =>
      [...forms, ...forms.map((form) => `${form} rupees`), ...forms.map((form) => `${form} रुपये`)].filter((text) =>
        (["en", "hi"] as const).some((lang) => run(question, text, { lang, version, isFollowUp: question === check.followUp }).verdict !== "correct"),
      ),
    );
    expect(failed).toEqual([]);
  });
});

describe("an opening no", () => {
  const helping = { prism: { reason_match: 0.99, no: 0.99 } };
  test("straight before an amount answers the question", () => {
    expect(run(loan1.first, "No 3,600 short").verdict).toBe("correct");
    expect(run(loan1.first.followUp, "nahi 3,600", { isFollowUp: true }).verdict).toBe("correct");
  });
  test.each([
    "No, no 3,600 short", "no shortage of 3,600", "No fee is cut", "No, no fee is cut", "No processing fee is deducted",
    "No less money will come", "nahi fees kategi", "No 3,600 is cut",
  ])("%s", (text) => expect(run(loan1.first, text, helping).verdict).not.toBe("correct"));
});

describe("one conclusion, about the person who answers", () => {
  test.each([
    [loan1.first, "3,600 short, no, 76,400"],
    [loan1.first, "No, brother gets 76,400"],
    [loan2.first, "500, no, 1,000"],
    [loan2.first, "brother pay 1,000"],
    [loan2.first, "is 1,000"],
    [loan2.first, "will be 1,000"],
    [loan2.first, "1,000 for 2%"],
    [gym.first, "Yes, half of 6,750"],
  ])("%#: %s", (question, text) => expect(run(question, text, { prism: sure })).toMatchObject({ verdict: "unclear", reply: "just_amount" }));
  test("a person who is only spoken to changes nothing", () => {
    for (const text of ["Sir, 1,000", "bhaiya 1,000", "1,000 brother"]) expect(run(loan2.first, text).verdict).toBe("correct");
  });
  test("a reason beside another amount does not pass", () => {
    expect(run(gym.first, "Yes, half of the remaining months, 1,500", { prism: sure }).verdict).not.toBe("correct");
  });
  test("half 6,750 ends on the right amount", () => expect(run(gym.first, "Yes, half 6,750").verdict).toBe("correct"));
  test("on the retry the loan is 80,000 and the course is 78,000", () => {
    const retry = { version: "retry" } as const;
    expect(run(loan1.retry, "The loan is 80,000, I need 78,000, so 1,600 short", retry).verdict).toBe("correct");
    for (const text of ["The loan is 78,000, 1,600 short", "I need 80,000, 1,600 short", "1,600 short but 3,600 short", "1,600 short, no, 3,600"]) {
      expect(run(loan1.retry, text, retry).verdict).toBe("unclear");
    }
  });
});

describe("a right person is never told they are wrong", () => {
  test.each([
    [loan1.first, "Yes, there will be a shortage"],
    [loan1.first, "Yes, less money will come"],
    [loan1.first, "76,400 + 3,600 = 80,000"],
    [loan1.first, "I don't get that much"],
    [loan1.first, "I can't get it all"],
    [gym.first, "No refund, half of the remaining months"],
    [loan2.retry, "1,000 for two and 500 for one"],
  ])("%#: %s", (question, text) => expect(["unclear", "follow_up"]).toContain(run(question, text).verdict));
});

test("only an amount leads to a request for just the amount", () => {
  expect(run(loan1.first.followUp, "mangoes", { isFollowUp: true })).toMatchObject({ verdict: "unclear", reply: null });
  expect(run(loan1.first.followUp, "3,600 mangoes", { isFollowUp: true })).toMatchObject({ verdict: "unclear", reply: "just_amount" });
});

describe("the whole answer must be understood", () => {
  test.each([
    [loan1.first, "The fee is 76,400"],
    [loan1.first, "3,600 will come"],
    [loan1.first, "80,000 will come and 3,600 is cut"],
    [loan2.first, "1,000 bananas"],
    [loan2.first, "1,000 paise"],
    [loan2.first, '{"answer":1000}'],
    [gym.first, "I get 6,750"],
  ])("%#: right number, wrong or unknown words", (question, text) => {
    expect(run(question, text, { prism: sure })).toMatchObject({ verdict: "unclear", reply: "just_amount" });
  });
  test("working must be true, use known figures and reach the answer", () => {
    for (const text of ["500 each, so 1,000", "500 + 500 = 1000", "2 x 500 = 1000", "500 for one, so for two it is 1,000"]) {
      expect(run(loan2.first, text).verdict).toBe("correct");
    }
    for (const text of ["500 + 500", "300 + 700 = 1000", "500 x 3 = 1000", "1000 + 1000", "500 + 1000 = 1000"]) {
      expect(run(loan2.first, text).verdict).not.toBe("correct");
    }
    expect(run(gym.first, "9 x 1500 x 50% = 6750").verdict).toBe("correct");
    expect(run(gym.first, "9 months left, 13,500, half is 6,750").verdict).toBe("correct");
    expect(run(gym.first, "3 months left, 4,500, half is 6,750").verdict).not.toBe("correct");
    expect(run(loan1.first, "No, because 80,000 minus 3,600 is 76,400").verdict).toBe("correct");
  });
  test("Prism alone never passes: code must find the reason too", () => {
    for (const text of ["Yes, some penalty", "Yes, 50% of the joining fee", "Yes, half of one month", "It is written in the terms"]) {
      expect(run(gym.first, text, { prism: sure }).verdict).not.toBe("correct");
    }
    expect(run(loan1.first, "No because interest is too much", { prism: sure }).verdict).toBe("follow_up");
    expect(run(gym.first, "Yes, half of the remaining months", { prism: sure }).verdict).toBe("correct");
    expect(run(gym.first, "Yes, half of the remaining months").verdict).toBe("follow_up");
  });
  test("an answer over 1,000 characters is not read, and one under it is read quickly", () => {
    expect(run(loan2.first, `1,000${" ".repeat(1000)}`)).toMatchObject({ verdict: "unclear", rule: 1 });
    const start = performance.now();
    for (const part of ["है और ", "500 and ", "more extra ", "1,"]) run(loan2.first, part.repeat(1000 / part.length));
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe("Prism", () => {
  test("labels under the threshold are dropped", () => {
    const text = "The fee is taken out first";
    expect(run(loan1.first, text, { prism: { reason_match: 0.84 } }).verdict).toBe("follow_up");
    expect(run(loan1.first, text, { prism: { reason_match: 0.84 }, threshold: 0.8 }).verdict).toBe("correct");
    expect(run(loan1.first, text, { prism: { reason_match: 0.95, yes: 0.5 } }).verdict).toBe("correct");
  });
  test("disagreeing with code never passes", () => {
    const text = "Yes, it covers it after the fee";
    expect(run(loan1.first, text, { prism: { ...sure, no: 0.99 } }).verdict).toBe("unclear");
    expect(run(loan1.first, "No, 3,600 short", { prism: { yes: 0.99 } }).verdict).toBe("unclear");
    expect(run(loan2.first, "500", { prism: sure }).verdict).toBe("wrong");
    expect(run(loan1.first, "The fee is taken out first", { prism: { ...sure, off_topic: 0.95 } }).verdict).toBe("follow_up");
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
  expect(Object.keys(browser).sort()).toEqual(["LANGS", "MORE_CHECK_LANGS", "publicDocs", "publicLabels", "readAmounts"]);
});

describe("qualifiers that change a correct figure", () => {
  test.each(["I get 76400. That is what they cut", "No, no, 3600 short", "The gym will give me 76400"])("%s", (text) => {
    expect(run(loan1.first, text, { prism: sure }).verdict).toBe("unclear");
  });
  test("the processing fee stays the same when the shortfall changes", () => {
    expect(run(loan1.retry, "1600 short, it is the processing fee", { version: "retry" }).verdict).toBe("unclear");
    expect(run(loan1.first, "3600 short, it is the processing fee").verdict).toBe("correct");
  });
  test.each(["मुझे 3600 चाहिए", "3600 चाहिए मुझे"])("%s does not specify a shortfall", (text) => {
    expect(run(loan1.first, text, { lang: "hi" }).verdict).toBe("unclear");
    expect(run(loan1.first, text, { lang: "hi", english: "3600 short" }).verdict).toBe("unclear");
  });
  test("an explicit extra amount is a shortfall", () => {
    expect(run(loan1.first, "मुझे 3600 और चाहिए", { lang: "hi" }).verdict).toBe("correct");
  });
  test.each(["I pay gym 1000", "500 minus 500, 500 plus 500, 1000", "₹-1000", "₹ - 1000", "₹-१०००"])("%s", (text) => {
    expect(run(loan2.first, text).verdict).toBe("unclear");
  });
  test.each(["1500 for both instalments", "दोनों का मिलाकर 1500"])("%s does not cover three instalments", (text) => {
    expect(run(loan2.retry, text, { version: "retry" }).verdict).toBe("unclear");
  });
  test.each(["half the remaining month", "half of the remaining month fee", "6750 for all nine months", "6750 for the remaining nine months"])("%s", (text) => {
    expect(run(gym.first, text, { prism: { ...sure, yes: 1 } }).verdict).not.toBe("correct");
  });
});

describe("a figure must apply to the right expense", () => {
  test.each(["In total 3600 is needed for the course fee", "3600 is needed in total", "3600 is needed", "76400 comes so I must add that much", "I get 76400, I have to pay that much"])("%s", (text) => {
    expect(run(loan1.first, text, { prism: sure }).verdict).toBe("unclear");
  });
  test.each(["I still need the full 3600", "I still need 3600 altogether", "3600 is still needed in all"])("%s", (text) => {
    expect(run(loan1.first, text, { prism: sure }).verdict).toBe("unclear");
  });
  test.each(["मुझे कुल 3600 की जरूरत है", "मुझे 3600 की जरूरत है"])("%s", (text) => {
    expect(run(loan1.first, text, { lang: "hi" }).verdict).toBe("unclear");
    expect(run(loan1.first, text, { lang: "hi", english: "3600 is needed" }).verdict).toBe("unclear");
  });
  test("still needed and that much can describe the shortfall", () => {
    expect(run(loan1.retry, "अभी भी 1600 की जरूरत है", { version: "retry", lang: "hi", english: "1600 is still needed" }).verdict).toBe("correct");
    expect(run(loan1.first, "3600 short, I have to pay that much").verdict).toBe("correct");
  });
  test.each(["the bank will charge me 6750", "I pay the bank 6750", "half the remaining month’s fee"])("%s", (text) => {
    expect(run(gym.first, text, { prism: { ...sure, yes: 1 } }).verdict).not.toBe("correct");
  });
  test.each(["-Rs.1000", "- Rs. 1000", "(-1000)", "-INR 1000", "- INR 1000", "₹(-1000)", "-रुपये 1000", "-rupees 1000", "-Rs. (1000)", "-(1000)"])("%s", (text) => {
    expect(run(loan2.first, text).verdict).toBe("unclear");
  });
  test("the rupee suffix is not a negative sign", () => expect(run(loan2.first, "1000/-").verdict).toBe("correct"));
});

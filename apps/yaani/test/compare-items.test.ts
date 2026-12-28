import { expect, test } from "vitest";
import { askedItems, asMessage, wholeItems } from "@/lib/compare-items";
import type { Comparison } from "@/lib/compare-view";
import { SAMPLE_PAPER } from "@/lib/compare-text";
import { policySums } from "@/lib/policy-sums";

const line = (title: string, text: string) => ({ title, text, signature: "s" });
const RESULT: Comparison = {
  answers: [{ question: "How long do I pay?", quotes: ["Premium Paying Term 12 Years"], line: line("What you pay", "You pay for 12 years."), outcome: "answered", say: line("Question 1: What you pay", "You pay for 12 years.") }],
  points: [
    { said: "it doubles", verdict: "different", quotes: ["You get Rs. 5,40,000."], line: line("Money back", "You get Rs. 5,40,000."), say: line("Promise 1: Money back", "The paper says something else. You get Rs. 5,40,000.") },
    { said: "a free watch", verdict: "missing", quotes: [], line: null, twice: true, say: line("Promise 2", "The paper doesn't settle this.") },
  ],
  sums: { line: line("The full sum", "In all, you pay ₹6,00,000."), quotes: ["Annualised Premium ₹ 50,000.00"], when: null, loan: null, growth: null, bonus: null, each: 50_000, times: 12, total: 6_00_000, ask: line("Now you tell me", "How much?"), right: line("That's right", ""), again: line("Not yet", "") },
  partial: false,
};

test("answers come first, then the sum, then the promises, and last a question back", () => {
  const items = askedItems(RESULT, "en");
  expect(items.map(({ key }) => key)).toEqual(["answer0", "sums", "point0", "point1", "check"]);
  // What is heard can be found on the page.
  for (const { label, say } of items) if (label) expect(say!.title.startsWith(label)).toBe(true);
});
test("no sum means nothing to ask back", () => {
  expect(askedItems({ ...RESULT, sums: null }, "en").map(({ key }) => key)).toEqual(["answer0", "point0", "point1"]);
});
test("when the money moves comes after the sum, and is not read out twice", () => {
  const when = { line: line("When you get money", "After 13 years."), quotes: ["Policy Term 24 Years"], term: 24, pays: 12, gets: 12, first: 13, isExact: true, start: null };
  const sums = { ...RESULT.sums!, when };
  expect(askedItems({ ...RESULT, sums }, "en").map(({ key }) => key)).toEqual(["answer0", "sums", "when", "point0", "point1", "check"]);
  const told = { ...RESULT.answers[0]!, line: when.line };
  expect(askedItems({ ...RESULT, answers: [told], sums }, "en").find(({ key }) => key === "when")).toMatchObject({ say: null, text: null });
});
test("how much it grows comes straight after the fixed sum, then what the bonus could add, each in words of its own", () => {
  const growth = { line: line("How much it grows", "About 0.7% a year."), quotes: ["Policy Term 15 Years"] };
  const bonus = { line: line("The bonus", "It can add more."), quotes: ["Future bonus rates are not guaranteed."], takesRate: true };
  const items = askedItems({ ...RESULT, sums: { ...RESULT.sums!, growth, bonus } }, "en");
  expect(items.map(({ key }) => key)).toEqual(["answer0", "sums", "growth", "bonus", "point0", "point1", "check"]);
  expect(items[2]).toMatchObject({ text: "About 0.7% a year.", quotes: growth.quotes, say: growth.line });
  expect(items[3]).toMatchObject({ text: "It can add more.", quotes: bonus.quotes, say: bonus.line });
});
test("a line with no safe translation is still shown, and the voice skips it", () => {
  const [item] = wholeItems({ basics: [], points: [{ quote: "Late fee Rs. 500.", lines: { en: line("Late fee", "You pay Rs. 500."), hi: null, mr: null } }] }, [], "hi");
  expect(item).toMatchObject({ say: null, quotes: ["Late fee Rs. 500."], label: "ज़रूरी बात 1" });
  expect(item!.text).toBeTruthy();
});
test("the rest of the paper starts with the basics, and never explains one line twice", () => {
  const point = (quote: string) => ({ quote, lines: { en: line("Title", "Text."), hi: null, mr: null } });
  const basic = { question: "What if I can't pay on time?", quotes: ["Stopping early. The policy lapses."], line: line("Lapse", "It ends."), outcome: "answered" as const, say: line("What if I can't pay on time?", "It ends.") };
  const unsaid = { ...basic, question: "What if I want to leave early?", quotes: [], line: null, outcome: "not_found" as const };
  const items = wholeItems({ basics: [basic, unsaid], points: [point("The policy lapses."), point("You get Rs. 5,40,000."), point("Late fee Rs. 500.")] }, askedItems(RESULT, "en"), "en");
  expect(items.map(({ key, quotes }) => [key, quotes])).toEqual([["basic0", basic.quotes], ["basic1", []], ["whole0", ["Late fee Rs. 500."]]]);
  expect(items[1]!.text).toContain("couldn't find this");
});
test("the message to keep has every answer with its line from the paper, and not the question back", () => {
  const message = asMessage(askedItems(RESULT, "en"), "en");
  expect(message).toContain("Question 1: “How long do I pay?”\nYou pay for 12 years.\nThe paper says: “Premium Paying Term 12 Years”");
  expect(message).toContain("Promise 1: “it doubles”\nThe paper says something else. You get Rs. 5,40,000.");
  expect(message).not.toContain("Now you tell me");
});
test("the sample shows a full sum too", () => {
  expect(policySums(SAMPLE_PAPER)).toMatchObject({ pays: { total: 5_00_000_00, years: 10 }, gets: { total: 5_40_000_00, years: null } });
});

test("the initial comparison carries both choices when the question needs clarification", () => {
  const choices = ["First scheduled payout", "Closing the policy early"] as const;
  const prompt = line("Which do you mean?", "Do you mean the first payout, or leaving early?");
  const answers = [{ question: "When can I cash out?", choices, outcome: "clarify" as const, quotes: [], line: prompt, say: prompt }];
  expect(askedItems({ ...RESULT, answers }, "en")[0]).toMatchObject({ choices, quotes: [], text: prompt.text });
});

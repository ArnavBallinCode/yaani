import { expect, test } from "vitest";
import { gradeCase, helpful, type Case } from "./grading-set";

const passes = (step: string, original: string, version: Case["version"] = "first") => {
  const c: Case = { step, original, lang: step === "loan.check1" ? "mr" : "hi", version, expect: "correct" };
  return gradeCase(c, helpful(c)).verdict === "correct";
};

test("the lender keeps the fee and sends the rest, never the other way round", () => {
  const say = (kept: number, sent: number) => `कंपनी ${kept} स्वतःकडे ठेवेल आणि ${sent} पाठवेल.`;
  const amounts = [3600, 76400, 80000];
  const pairs = amounts.flatMap((a) => amounts.map((b) => [a, b] as const));
  expect(pairs.filter(([a, b]) => passes("loan.check1", say(a, b)))).toEqual([[3600, 76400]]);
  expect(passes("loan.check1", "मी 3600 स्वतःकडे ठेवेल आणि 76400 पाठवेल.")).toBe(false);
  expect(passes("loan.check1", "कंपनी 3600 स्वतःकडे ठेवेल आणि 76400 पाठवेल नाही.")).toBe(false);
  expect(passes("loan.check1", say(3600, 76400), "retry")).toBe(false);
});

test.each([
  ["loan.check2", "first", "दो", 1000],
  ["loan.check2", "retry", "तीन", 1500],
  ["portal.each_time", "first", "दो", 700],
] as const)("late charges use the current count and document rate for %s %s", (step, version, count, total) => {
  const matches = (answer: string) => passes(step, answer, version);
  const say = (n: string, amount: number) => `${n} बार की देरी पर ${amount} रुपये।`;
  expect(matches(say(count, total))).toBe(true);
  expect(matches(say(count === "दो" ? "तीन" : "दो", total))).toBe(false);
  expect(matches(say(count, total * 2))).toBe(false);
  expect(matches("शायद " + say(count, total))).toBe(false);
  expect(matches(say(count, total) + " नहीं।")).toBe(false);
});

test("one missed payment names the rate, two name the total", () => {
  const say = (one: number, two: number) => `एक चूक ${one}, दो चूक ${two}।`;
  expect(passes("loan.check2", say(500, 1000))).toBe(true);
  expect(passes("loan.check2", say(1000, 500))).toBe(false);
  expect(passes("loan.check2", say(1000, 1000))).toBe(false);
  expect(passes("loan.check2", say(600, 1000))).toBe(false);
  expect(passes("loan.check2", say(500, 1000), "retry")).toBe(false);
});

test.each([
  ["loan.check2", "first", 1000],
  ["loan.check2", "retry", 1500],
  ["portal.each_time", "first", 700],
] as const)("Marathi late charges still need a definite total for %s %s", (step, version, total) => {
  const accepts = (original: string) => {
    const c: Case = { step, version, original, lang: "mr", expect: "correct" };
    return gradeCase(c, helpful(c)).verdict === "correct";
  };
  for (const reply of [
    (amount: number) => `${amount} रुपये दंड बसेल.`,
    (amount: number) => `मला ${amount} रुपये वेगळे भरावे लागतील.`,
  ]) {
    expect(accepts(reply(total))).toBe(true);
    expect(accepts(reply(total / 2))).toBe(false);
    expect(accepts(reply(total === 1000 ? 1500 : 1000))).toBe(false);
    expect(accepts("कदाचित " + reply(total))).toBe(false);
    expect(accepts(reply(total).replace(".", " नाही."))).toBe(false);
  }
  expect(accepts("हजार रुपये दंड बसेल.")).toBe(total === 1000);
});

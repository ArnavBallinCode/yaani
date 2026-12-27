import { expect, test } from "vitest";
import { fieldExample, SAMPLE_TERMS } from "../app/benchmarks/field-example";
import { fromSchedule } from "@/lib/ask-schedule";

test("the field example separates a calculated payout from an unproven exit date", async () => {
  const example = await fieldExample();
  expect(example.prompt).toMatch(/payout/i);
  const [payout, exit] = example.answers;
  expect(payout?.text).toContain("2032");
  expect(payout?.quotes).toContain("Policy Term 24 Years");
  expect(exit?.text).toMatch(/couldn't verify/i);
  expect(exit?.text).not.toMatch(/\d|₹/);
  expect(exit?.quotes).toEqual(["A policy surrendered in the third year pays 35% of the total premiums paid."]);
  for (const answer of example.answers) {
    expect(answer.quotes.length).toBeGreaterThan(0);
    for (const quote of answer.quotes) expect(SAMPLE_TERMS).toContain(quote);
    expect(answer).not.toHaveProperty("signature");
  }
});

test("the offline schedule cannot invent a classification", async () => {
  expect(await fromSchedule(null, SAMPLE_TERMS, "What is the return?", "en", { today: "2026-12-28", start: null })).toBeNull();
});

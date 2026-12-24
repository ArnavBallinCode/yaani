import { expect, test } from "vitest";
import { priceLoan } from "@/lib/loan";
import type { PricedLoan } from "@/lib/loan-view";

const loan = { borrowed: 100_000, received: 95_500, instalment: 9_333, months: 12, told: 12, listed: 2_500 };
const spoken = (lines: PricedLoan["lines"]) => lines.map(({ text }) => text).join(" ");
const price = (change: object = {}, lang = "en") => priceLoan({ ...loan, ...change, lang }) as PricedLoan;

test("says every part of the cost once, with code's own figures", () => {
  const { cost, lines } = price();
  expect(cost.rate).toBe(30.5);
  expect(lines.map(({ title }) => title)).toEqual(["The whole cost", "Cut before it reached you", "Not in the Key Facts Statement", "The instalment is higher than that rate gives", "Two different rates"]);
  expect(spoken(lines)).toContain("₹16,496");
  expect(spoken(lines)).toContain("₹2,000 of what was cut");
  expect(spoken(lines)).toContain("flat rate");
});
test.each(["en", "hi", "mr"])("every line in %s has the same figures and can be read aloud", (lang) => {
  const { lines } = price({}, lang);
  expect(lines).toHaveLength(5);
  for (const { title, text } of lines) expect([title.length <= 120, text.length <= 600]).toEqual([true, true]);
  for (const figure of ["₹1,11,996", "₹95,500", "₹16,496", "₹4,500", "₹2,000", "₹8,885", "₹9,333", "₹5,377", "30.5%"]) expect(spoken(lines)).toContain(figure);
});
test("an honest loan is not made to look bad", () => {
  const { lines } = price({ received: 100_000, instalment: 8_885, listed: 0 });
  expect(lines.map(({ title }) => title)).toEqual(["The whole cost"]);
});
test("works without the rate or the statement", () => {
  const { cost, lines } = price({ told: null, listed: null });
  expect([cost.unlisted, cost.fair]).toEqual([null, null]);
  expect(lines).toHaveLength(2);
});
test("refuses numbers that cannot be right, and anything that is not a number", () => {
  expect(priceLoan({ ...loan, received: 200_000, lang: "en" })).toEqual({ problem: "received_more" });
  expect(() => priceLoan({ ...loan, months: "12", lang: "en" })).toThrow();
  expect(() => priceLoan({ ...loan, lang: "ta" })).toThrow();
});

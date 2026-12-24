import { expect, test } from "vitest";
import { readLoanInput } from "@/lib/loan-input";

test.each(["50 000", "10 20", "1,2,3", "1,00", "₹1 ₹2", "10.2.3", "५ ०००", "-400", "10.005", "100000.00000000000001", "50%", "1, 000"])("refuses ambiguous or malformed money %s", (text) => {
  expect(readLoanInput(text, "en", "borrowed")).toBeNull();
});

test.each([
  ["₹1,00,000", 100000], ["Rs. 95,500.50", 95500.5], ["1 lakh", 100000],
  ["९,३३३.२५", 9333.25], ["0.29", 0.29], ["100,000.20", 100000.20],
] as const)("accepts %s", (text, value) => {
  expect(readLoanInput(text, "en", "borrowed")).toBe(value);
});

test("the yearly rate is not a rupee field", () => {
  expect(readLoanInput("10.125 %", "en", "told")).toBe(10.125);
});

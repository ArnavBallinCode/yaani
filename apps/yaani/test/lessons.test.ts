import { expect, test } from "vitest";
import { loanFixture } from "@yaani/core/server";
import { lessons } from "@/lib/lessons";
import { signed } from "@/lib/signature";
import { spoken } from "@/lib/summary";

test.each(["en", "hi", "mr"] as const)("the %s lessons show their arithmetic and link to the matching tool", (lang) => {
  const [fee, emi, cash] = lessons(lang);
  expect(fee.quotes).toEqual([loanFixture.facts.amount.quotes[0].text, loanFixture.facts.fee.quotes[0].text]);
  expect(fee.answer).toBe("₹76,400");
  expect(fee.working).toEqual(["₹80,000 − ₹3,600 = ₹76,400"]);
  expect(emi.answer).toBe("A");
  expect(emi.working).toEqual(["A · ₹5,258 × 18 = ₹94,644", "B · ₹4,200 × 24 = ₹1,00,800", "₹1,00,800 − ₹94,644 = ₹6,156"]);
  expect(emi.explanation.text).toContain("6,156");
  expect(cash.working).toEqual(["₹3,000 × 6 = ₹18,000", "₹18,000 − ₹17,200 = ₹800"]);
  expect(cash.answer).toBe("₹800");
  expect(cash.explanation.text).toContain("800");
  expect([fee.href, emi.href, cash.href]).toEqual(["/demo/loan", "/offers?sample=1", "/lens"]);
  for (const { choices, answer, explanation } of [fee, emi, cash]) {
    expect(choices.filter((choice) => choice === answer)).toHaveLength(1);
    expect(signed(lang, spoken(explanation), explanation.signature)).toBe(true);
  }
});

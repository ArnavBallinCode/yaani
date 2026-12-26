import { expect, test } from "vitest";
import { helpText } from "@/lib/help-text";
import { addsInterest } from "@/lib/summary-terms";
import { READ_LANGS } from "@/lib/summary-view";

const fee = "Early closure fee. You pay a charge of 4% of the outstanding principal.";
test.each(READ_LANGS)("catches an added interest term in %s even when the percent is unchanged", lang => {
  const changed = "4% " + helpText[lang].topics.interest[0];
  expect(addsInterest(fee, changed, lang)).toBe(true);
  expect(addsInterest("Interest of 4% and a closure fee.", changed, lang)).toBe(false);
  expect(addsInterest("Annual rate of 4%.", changed, lang)).toBe(false);
});

test("catches the observed substitution and inflections, including invisible formatting", () => {
  expect(addsInterest(fee, "4% வட்டி", "ta")).toBe(true);
  expect(addsInterest("A 4% penalty.", "4% வட்\u200dடியை", "ta")).toBe(true);
  expect(addsInterest("An account surcharge.", "Interest", "en")).toBe(true);
  expect(addsInterest(fee, "4% interest செலுத்த வேண்டும்", "ta")).toBe(true);
  expect(addsInterest(fee, "4% கட்டணம்", "ta")).toBe(false);
  expect(addsInterest("No interest or charges.", "வட்டி இல்லை", "ta")).toBe(false);
});

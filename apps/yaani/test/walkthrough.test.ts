import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { journeyText } from "@/app/demo/journey-text";
import { opening, roundAt } from "@/lib/opening";
import { SAMPLE_LINES } from "@/lib/practice-call";
import { walkthrough } from "@/lib/walkthrough";
import { SUMMARY_LANGS } from "@/lib/summary-view";

test.each(SUMMARY_LANGS)("the %s walkthrough quotes the original and compares equal payouts", lang => {
  const demo = walkthrough(lang);
  expect(demo.report).toContain("Fictional");
  const lines = publicDocs["udaan-loan-v1"].terms.split("\n");
  const { amount, fee, repayment, alternative } = demo.sources;
  for (const [source, n] of [[amount, 1], [fee, 2], [repayment, 4]] as const) {
    expect(source.label).toMatch(new RegExp(` ${n}$`));
    expect(lines[n - 1]).toContain(source.text);
  }
  expect(fee.text).toContain(opening.line);
  expect(fee.text).toContain(SAMPLE_LINES.fee);
  expect(fee.text).toContain(SAMPLE_LINES.received);
  expect(repayment.text).toBe(SAMPLE_LINES.total);
  expect(alternative.text).toContain(demo.received);
  for (const { label, text } of Object.values(demo.sources)) expect(demo.report).toContain(label + "\n" + text);
  expect(demo.schedules.map(s => s.cost)).toEqual(["₹94,644 − ₹76,400 = ₹18,244", "₹1,00,800 − ₹76,400 = ₹24,400"]);
  expect(demo.cheaper).toBe("A");
  expect(demo.difference).toBe("₹6,156");
  expect(demo.conclusion).toContain(demo.difference);
  expect(demo.report).toContain(demo.conclusion);
});

test.each(SUMMARY_LANGS)("the %s walkthrough keeps the original offer after a retry", lang => {
  const demo = walkthrough(lang);
  const { steps } = journeyText(lang, demo);
  expect(demo.borrowed).toBe(roundAt(0).borrowed);
  expect(demo.fee).toBe(opening.fee);
  expect(demo.received).toBe(roundAt(0).received);
  expect(steps[0]!.title).toContain(demo.borrowed);
  expect(steps[1]!.title).toContain(demo.fee);
  expect(steps[1]!.lead).toBe(demo.description);
  expect(steps[2]!.lead).toContain(demo.received);
  expect(steps.at(-1)!.title).toContain(demo.difference);
});

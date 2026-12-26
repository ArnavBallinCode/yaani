import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { walkthrough } from "@/lib/walkthrough";
import { SUMMARY_LANGS } from "@/lib/summary-view";

test.each(SUMMARY_LANGS)("the %s walkthrough quotes the original and compares equal payouts", lang => {
  const demo = walkthrough(lang);
  expect(demo.report).toContain("Fictional");
  expect(publicDocs["udaan-loan-v1"].terms).toContain(demo.quotes[1]);
  expect(demo.schedules.map(s => s.cost)).toEqual(["₹94,644 − ₹76,400 = ₹18,244", "₹1,00,800 − ₹76,400 = ₹24,400"]);
  expect(demo.cheaper).toBe("A");
  expect(demo.conclusion).toContain("₹6,156");
  expect(demo.report).toContain(demo.conclusion);
});

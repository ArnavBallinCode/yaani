import { expect, test } from "vitest";
import { agreements, findPaper, paperExamples } from "@/lib/agreement-examples";
import { SUMMARY_LANGS } from "@/lib/summary-view";

test("only a named fictional paper can be loaded from a sample link", () => {
  for (const id of [null, "", "loan", "gym", "constructor", "__proto__", "some other terms"]) {
    expect(findPaper(id)).toBeUndefined();
  }
  for (const example of paperExamples) {
    const link = new URL(example.href, "https://example.org");
    expect(link.pathname).toBe("/lens");
    expect(findPaper(link.searchParams.get("sample"))).toBe(example);
    expect(example.text.split("\n")).toContain(example.line);
  }
});

test.each(SUMMARY_LANGS)("each %s card has a distinct question and each explanation leaves the figures to its source", lang => {
  const questions = new Set(agreements.map(example => example.question[lang]));
  expect(questions.size).toBe(agreements.length);
  for (const item of agreements) {
    const script = lang === "en" ? /[a-z]/ : /[\u0900-\u097F]/;
    expect(item.name[lang]).toMatch(script);
    expect(item.question[lang]).toMatch(script);
    if ("explanation" in item) {
      expect(item.explanation[lang]).toMatch(script);
      expect(item.explanation[lang]).not.toMatch(/[₹\p{N}]/u);
    }
  }
});

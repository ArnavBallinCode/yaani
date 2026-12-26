import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { Originals } from "@/app/summary/originals";
import type { ReadLang, Summary } from "@/lib/summary-view";

const line = { title: "Example", text: "Approved explanation", signature: "not-public-copy" };
const summary: Summary = {
  kind: "page", partial: false,
  points: [
    { quote: "First clause.", lines: { en: line, hi: line, mr: line, bn: null } },
    { quote: "Second <clause>.", lines: { en: line, hi: null, mr: line, bn: null } },
  ],
};
const show = (lang: ReadLang) => renderToStaticMarkup(createElement(Originals, {
  lang, summary, label: "On the page", onEnglish() {},
}));

test("a partial translation keeps just the missing source available on demand", () => {
  const html = show("hi");
  expect(html).toContain("Second &lt;clause&gt;.");
  expect(html).not.toContain("First clause.");
  expect(html).not.toContain("open=");
  expect(html).toContain("See all in English");
  expect(html).not.toContain(line.signature);
  expect(html).not.toContain(line.text);
});

test.each(["bn", "ur"] as const)("if %s has no verified translations, all quotes are open in source order", lang => {
  const html = show(lang);
  expect(html).toContain("open=");
  expect(html).toMatch(/First clause\..*Second &lt;clause&gt;\./);
  expect(html).toContain('dir="auto"');
});

test("complete summaries have no duplicate source panel", () => {
  expect(show("mr")).toBe("");
  expect(show("en")).toBe("");
});

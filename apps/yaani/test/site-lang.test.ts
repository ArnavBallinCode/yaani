import { expect, test, vi } from "vitest";
import { guideText } from "@/lib/guide";
import { homeText } from "@/lib/home-text";
import { menuText } from "@/lib/menu-text";
import { ownOfferText } from "@/lib/own-offer-text";
import { portalText } from "@/lib/portal-text";
import { agentText } from "@/lib/practice-agent-text";
import { practiceCallText } from "@/lib/practice-call-text";
import { situationText } from "@/lib/situation-text";
import { langOf } from "@/lib/site-lang";
import { MORE_LANGS } from "@/lib/summary-view";
import { welcomeText } from "@/lib/welcome-text";

vi.mock("next/headers", () => ({ cookies: async () => new Map() }));

/** Every line of a text, with the lines that take an amount filled in. */
function linesOf(text: unknown, path = ""): [string, string][] {
  if (typeof text === "string") return [[path, text]];
  if (typeof text === "function") return [[path, String(text("₹80,000"))]];
  return Object.entries(text as object).flatMap(([key, value]) => linesOf(value, `${path}.${key}`));
}
const figures = (line: string) => [...line.matchAll(/₹?\d[\d,.]*\d%?/g)].map(([found]) => found).sort();

test("a saved language is used, and anything else means nobody has picked", () => {
  expect(langOf("hi")).toEqual({ lang: "hi", isChosen: true, picked: "hi" });
  for (const saved of [undefined, "", "xx", "<script>"]) expect(langOf(saved)).toEqual({ lang: "en", isChosen: false, picked: null });
});

test("a page that comes in three languages stays in English for the others, and still knows what was picked", () => {
  for (const lang of MORE_LANGS) expect(langOf(lang)).toEqual({ lang: "en", isChosen: false, picked: lang });
});

test.each([["guide", guideText], ["home", homeText], ["menu", menuText], ["own offer", ownOfferText], ["portal", portalText], ["practice", practiceCallText], ["practice agent", agentText], ["situations", situationText], ["welcome", welcomeText]] as const)("the %s text is complete in every language", (_, text) => {
  const english = linesOf(text.en);
  for (const lang of ["hi", "mr"] as const) {
    const lines = linesOf(text[lang]);
    expect(lines.map(([path]) => path)).toEqual(english.map(([path]) => path));
    for (const [path, line] of lines) if (path !== ".example") expect(line, `${lang}${path}`).toMatch(/[\u0900-\u097F]/);
  }
});

test("a translation never changes a figure", () => {
  for (const text of [guideText, homeText, menuText, ownOfferText, practiceCallText, agentText, situationText]) {
    const english = linesOf(text.en);
    for (const lang of ["hi", "mr"] as const) linesOf(text[lang]).forEach(([path, line], i) => expect(figures(line), `${lang}${path}`).toEqual(figures(english[i]![1])));
  }
});

test("the welcome promises understanding, never safety", () => {
  for (const [, line] of linesOf(welcomeText)) expect(line).not.toMatch(/secure|safe|guarantee|सुरक्षित/i);
});

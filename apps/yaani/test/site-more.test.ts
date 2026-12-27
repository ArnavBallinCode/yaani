import { describe, expect, test } from "vitest";
import { PAGE, type Topic } from "@/lib/help-topics";
import { helpText } from "@/lib/help-text";
import { homeText } from "@/lib/home-text";
import { homeTextMore, tryCheckText } from "@/lib/home-text-more";
import { isMoreCheck } from "@/lib/lines";
import { menuText, type ToolName } from "@/lib/menu-text";
import { loanExample, readText } from "@/lib/read-text";
import { MORE_LANGS, READ_LANGS, SCRIPTS } from "@/lib/summary-view";
import { welcomeText } from "@/lib/welcome-text";

/** Every line of a text, with the lines that take an amount filled in. */
function linesOf(text: unknown, path = ""): [string, string][] {
  if (typeof text === "string") return [[path, text]];
  if (typeof text === "function") return [[path, String(text("₹80,000"))]];
  return Object.entries(text as object).flatMap(([key, value]) => linesOf(value, `${path}.${key}`));
}
const pathsOf = (text: unknown) => linesOf(text).map(([path]) => path).sort();
const TOPIC_PAGES = (Object.keys(PAGE) as Topic[]).filter((topic) => ["paper", "cost", "promise", "cancel", "offers", "practice"].includes(topic));

describe.each(MORE_LANGS)("the site in %s", (lang) => {
  const all = { home: homeTextMore[lang], menu: menuText[lang], read: readText[lang], welcome: welcomeText[lang] };

  test("every line is in its own letters", () => {
    for (const [path, line] of linesOf(all)) if (path !== ".menu.docs") expect(line, path).toMatch(SCRIPTS[lang]);
  });

  test("no line is missing from the check on the first screen", () => {
    expect(pathsOf(homeTextMore[lang].opening)).toEqual(pathsOf(homeText.en.opening));
  });

  test("a line that takes an amount shows it once, and no other line has one", () => {
    for (const [path, line] of linesOf(homeTextMore[lang].opening)) {
      const amounts = line.match(/₹[\d,]+/g) ?? [];
      expect(amounts, path).toEqual([".ask", ".wrong", ".cut"].includes(path) ? ["₹80,000"] : []);
    }
  });

  test("a page has the same name in the menu as in the ask box", () => {
    expect(TOPIC_PAGES).toHaveLength(6);
    for (const topic of TOPIC_PAGES) {
      const page = PAGE[topic]!.slice(1) as ToolName;
      expect(menuText[lang].tools[page][0], page).toBe(helpText[lang].topics[topic][0]);
    }
  });

  test("it says which pages aren't in this language yet", () => {
    for (const part of ["{read}", "English", "हिन्दी", "मराठी"]) expect(homeTextMore[lang].rest).toContain(part);
    // Only a language that the spoken check comes in may promise it.
    expect(homeTextMore[lang].rest.includes("{check}")).toBe(isMoreCheck(lang));
    if (isMoreCheck(lang)) expect(tryCheckText[lang]).toMatch(SCRIPTS[lang]);
  });
});

test.each(READ_LANGS)("in %s, the page that explains a paper names Sarvam, the button and the file limit", (lang) => {
  for (const line of loanExample[lang]) expect(line).toMatch(SCRIPTS[lang]);
  const { privacy, errors, go } = readText[lang];
  expect(privacy).toContain("Sarvam");
  if (MORE_LANGS.some((code) => code === lang)) expect(privacy).toContain(`“${go}”`);
  expect(errors.bad_file).toContain("4 MB");
  expect(errors.server).toBeTruthy();
});

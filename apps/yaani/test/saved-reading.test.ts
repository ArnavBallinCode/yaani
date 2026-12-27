import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { numbersHold, spoken } from "@/lib/summary";
import { digitsHold, sameDigits } from "@/lib/summary-digits";
import { hasVoice, isMore, READ_LANGS, SCRIPTS } from "@/lib/summary-view";
import reading from "../app/benchmarks/reading.json";
import languageTest from "../../../tests/reader/language-test.json";
import first from "../../../tests/reader/scan.json";
import observation from "../../../tests/reader/recheck.json";

const clauses = publicDocs["udaan-loan-v1"].terms.split("\n");
const original = clauses[reading.clause - 1]!;
const en = reading.items.en;

test("the second scan is a separate observation, including its missing Tamil rendering", () => {
  expect(reading.id).toBe("udaan-loan-v1");
  expect(observation.image).toBe(first.image);
  expect(observation.sourceLines).toEqual([6, 2]);
  expect(observation.sourceLines[observation.selected]).toBe(reading.clause);
  expect(observation.quotes).toBe(observation.points);
  expect(observation.matched).toBe(clauses.length);
  expect(observation.languages.map(r => r.lang)).toEqual(READ_LANGS);
  expect(observation.languages.reduce((n, r) => n + r.accepted, 0)).toBe(27);
  for (const lang of READ_LANGS) {
    const r = observation.languages.find(row => row.lang === lang)!;
    expect(r.accepted).toBe(lang === "ta" ? 1 : 2);
    if (isMore(lang)) {
      expect(r.onFirst! + r.onSecond!).toBe(r.accepted);
      expect(r.accepted + r.unverified!).toBe(observation.points);
    }
  }
});

test("the recorded explanation has the charge in the same source clause", () => {
  expect(original).toContain("4% of the outstanding principal");
  expect(numbersHold(spoken(en), "en", original)).toBe(true);
  expect(Object.keys(reading.items)).toEqual(READ_LANGS.filter(l => l !== "ta"));
});

test.each(READ_LANGS)("the %s example keeps 4 percent and the captured audio when available", lang => {
  if (lang === "ta") {
    expect(existsSync(new URL("../public/examples/reader/ta.mp3", import.meta.url))).toBe(false);
    return;
  }
  const rendering = reading.items[lang];
  expect(Object.keys(rendering).sort()).toEqual(["text", "title"]);
  expect(SCRIPTS[lang].test(rendering.title)).toBe(true);
  expect(SCRIPTS[lang].test(rendering.text)).toBe(true);
  expect(rendering.text).toMatch(/4\s*(?:[%٪]|فیصد)/);
  expect(sameDigits(rendering.title, en.title)).toBe(true);
  expect(sameDigits(rendering.text, en.text)).toBe(true);
  if (isMore(lang)) expect(digitsHold(rendering.text, en.text)).toBe(true);
  else expect(numbersHold(spoken(rendering), lang, original)).toBe(true);
  const r = observation.languages.find(row => row.lang === lang)!;
  if (!hasVoice(lang)) {
    expect(r.audio).toBe("text-only");
    expect(r.sha256).toBeUndefined();
    return;
  }
  const mp3 = readFileSync(new URL("../public/examples/reader/" + lang + ".mp3", import.meta.url));
  expect(r.audio).toBe("returned");
  expect(createHash("sha256").update(mp3).digest("hex")).toBe(r.sha256);
});

test("all eleven recordings triggered the intended language from a different starting language", () => {
  expect(languageTest.example).toBe(observation.image);
  expect(languageTest.choices.map(row => row.lang)).toEqual(READ_LANGS.filter(hasVoice));
  for (const choice of languageTest.choices) {
    expect(choice.start).toBe(choice.lang === "en" ? "hi" : "en");
    expect(choice.selected).toBe(choice.lang);
    expect(choice.script).toBe(true);
    expect(Object.keys(choice).sort()).toEqual(["lang", "script", "selected", "start"]);
  }
});

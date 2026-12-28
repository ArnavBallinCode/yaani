// The practice call must hear a question however it's asked, and mustn't count one that nobody asked.
import { expect, test } from "vitest";
import { heardToday, isHeard, isTooMuch, practiceLines, type PracticeLine } from "./practice-lines";

type Hears = (line: PracticeLine) => PracticeLine["asks"];
const asking = practiceLines.filter(({ asks }) => asks.length > 0);
const quiet = practiceLines.filter(({ asks }) => asks.length === 0);
const heard = (hears: Hears) => asking.filter((line) => isHeard(line, hears(line))).length;
const tooMuch = (lines: readonly PracticeLine[], hears: Hears) => lines.filter((line) => isTooMuch(line, hears(line)));

test("every offer was tried in every language, with questions and without", () => {
  for (const offer of ["sample", "loan_app", "gold", "phone", "insurance"]) for (const lang of ["en", "hinglish", "hi", "mr"]) {
    for (const lines of [asking, quiet]) expect(lines.filter((line) => line.offer === offer && line.lang === lang).length, `${offer} ${lang}`).toBeGreaterThan(5);
  }
});

test("the results of the first reading are kept as they were", () => {
  expect([asking.length, practiceLines.length]).toEqual([327, 540]);
  expect([heard(({ before }) => before), tooMuch(practiceLines, ({ before }) => before).length]).toEqual([243, 23]);
  expect([heard(({ outcome }) => outcome), tooMuch(practiceLines, ({ outcome }) => outcome).length]).toEqual([311, 8]);
});

test("today's code does at least as well", () => {
  expect(heard((line) => heardToday(line))).toBeGreaterThanOrEqual(311);
  expect(tooMuch(practiceLines, (line) => heardToday(line)).length).toBeLessThanOrEqual(8);
});

test("without Sarvam, the word lists do no worse than before", () => {
  expect(heard((line) => heardToday(line, null))).toBeGreaterThanOrEqual(243);
  expect(tooMuch(practiceLines, (line) => heardToday(line, null)).length).toBeLessThanOrEqual(23);
});

test("a line that asks about nothing hidden is left alone, but for one that talks of a cash price", () => {
  expect(tooMuch(quiet, (line) => heardToday(line)).map(({ text }) => text)).toEqual(["Cash mein sasta mil raha hai, sochunga."]);
});

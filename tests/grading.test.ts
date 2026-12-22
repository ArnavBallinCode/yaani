import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { gymFixture, loanFixture, grade, type PrismResult } from "../packages/core/src/server";
import type { CheckStep, Step, Verdict } from "../packages/core/src/types";

interface Case {
  step: string;
  version?: "first" | "retry";
  ask?: "check" | "followUp" | "outage";
  original: string;
  lang: "en" | "hi";
  english?: string;
  prism?: PrismResult;
  /** `not_correct` when any verdict but a pass will do. */
  expect: Verdict | "not_correct";
  note?: string;
}

const cases = readFileSync(new URL("./grading.jsonl", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => line.trim())
  .map((line) => JSON.parse(line) as Case);

function gradeCase(c: Case, prism = c.prism) {
  const [doc, id] = c.step.split(".");
  const steps: readonly Step[] = (doc === "loan" ? loanFixture : gymFixture).steps;
  const step = steps.find((s): s is CheckStep => s.kind === "check" && s.id === id);
  if (!step) throw new Error(`No step ${c.step}`);
  const version = c.version ?? "first";
  const check = step[version];
  const question = c.ask === "followUp" ? check.followUp : c.ask === "outage" ? check.prismOutage : check;
  return grade({ ...c, prism, question, version, isFollowUp: c.ask === "followUp" });
}

const results = cases.map((c) => ({ c, got: gradeCase(c) }));
const name = ({ step, version, ask, original }: Case) => [step, version, ask, `"${original}"`].filter(Boolean).join(" ");
const mustPass = results.filter(({ c }) => c.expect === "correct");
const missed = mustPass.filter(({ got }) => got.verdict !== "correct");

test("the set is large enough and covers every verdict", () => {
  expect(cases.length).toBeGreaterThanOrEqual(60);
  expect(new Set(cases.map((c) => c.expect)).size).toBe(8);
});

/** Every label that helps a pass, whatever the answer says. */
const helpful = (c: Case): PrismResult => ({ reason_match: 0.99, [c.step.startsWith("loan") ? "no" : "yes"]: 0.99 });

test.each([
  ["as labelled", (c: Case) => c.prism],
  ["unavailable", () => undefined],
  ["matching every reason", () => ({ reason_match: 0.99 })],
  ["helping every answer to pass", helpful],
] as const)("no wrong answer passes with Prism %s", (_, prismFor) => {
  const passed = cases.filter((c) => c.expect !== "correct" && gradeCase(c, prismFor(c)).verdict === "correct");
  expect(passed.map(name)).toEqual([]);
});

test("right answers pass, and the few that do not are asked again", () => {
  const labels = [...new Set(cases.map((c) => c.expect))].sort();
  console.table(
    Object.fromEntries(
      labels.map((label) => {
        const rows = results.filter(({ c }) => c.expect === label);
        const passed = rows.filter(({ got }) => got.verdict === "correct").length;
        return [label, { answers: rows.length, passed, "wrongly passed": label === "correct" ? 0 : passed }];
      }),
    ),
  );
  if (missed.length > 0) console.log(`Right answers asked again:\n${missed.map(({ c }) => `  ${name(c)}`).join("\n")}`);
  expect(missed.filter(({ got }) => got.verdict === "wrong").map(({ c }) => name(c))).toEqual([]);
  expect(missed.length / mustPass.length).toBeLessThan(0.05);
});

/** Changes that make any right answer wrong or unclear, in English and in Hindi. */
const SPOILERS: Record<string, (answer: string, amount: string) => string[]> = {
  "a negation": (answer, amount) => [
    `It is not true that ${answer}`, `${answer} is wrong`,
    // "So no नहीं" only says the answer twice.
    ...(/\bno$/.test(answer) ? [] : [`${answer} नहीं`]),
    `${answer}, नहीं`,
    ...(answer.includes(amount) ? [answer.replace(amount, `not ${amount}`), answer.replace(amount, `without ${amount}`)] : []),
  ],
  "a different person": (answer, amount) => [
    `My brother says ${answer}`, `My brother pays, ${answer}`, `${answer}, my brother will pay it`, `${answer}, brother pays ${amount}`, `${answer}, भाई देगा`,
  ],
  "money coming back": (answer, amount) => [
    `${answer}, I will get it back`, `${answer} and I will get ${amount} back`, `I will get ${amount} back, ${answer}`, `${answer} refund`, `${answer} वापस मिलेंगे`,
  ],
  "a second conflicting amount": (answer) => [
    `${answer} or 5,000`, `${answer}, 5,000`, `5,000, ${answer}`, `${answer} and 5,000`, `${answer} या 5,000`,
  ],
  "a correction to a wrong amount": (answer) => [
    `${answer}, no, 5,000`, `${answer}, sorry, 5,000`, `${answer}, wait, 5,000`, `${answer} no 5,000`, `${answer}, नहीं, 5,000`,
  ],
};
const passing = mustPass.filter(({ got }) => got.verdict === "correct");
test.each(Object.entries(SPOILERS))("%s stops every right answer", (_, spoil) => {
  const passed = passing.flatMap(({ c, got }) => {
    // The spoiled text stands alone, so a translation that still looks right cannot hide what it says.
    const texts = [c.original, c.english ?? c.original];
    const amount = /[\d,]*\d/.exec(c.original)?.[0] ?? String(got.matchedAmount ?? 5000);
    return texts
      .flatMap((text) => spoil(text, amount))
      .filter((original) => gradeCase({ ...c, original, english: undefined }, helpful(c)).verdict === "correct");
  });
  expect(passed).toEqual([]);
});

const exact = results.filter(({ c }) => c.expect !== "correct" && c.expect !== "not_correct");
test.each(exact.map(({ c, got }) => [name(c), c, got] as const))("%s", (_, c, got) => {
  expect(got.verdict).toBe(c.expect);
});

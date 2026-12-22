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
  pick?: number;
  /** `not_correct` when any verdict but a pass will do. */
  expect: Verdict | "not_correct";
  needs105b?: boolean;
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

const exact = results.filter(({ c }) => c.expect !== "correct" && c.expect !== "not_correct");
test.each(exact.map(({ c, got }) => [name(c), c, got] as const))("%s", (_, c, got) => {
  expect(got.verdict).toBe(c.expect);
  expect(got.needs105b).toBe(c.needs105b ?? false);
});

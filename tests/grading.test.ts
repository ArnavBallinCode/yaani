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
  expect: Verdict;
  needs105b?: boolean;
  note?: string;
}

const cases = readFileSync(new URL("./grading.jsonl", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => line.trim())
  .map((line) => JSON.parse(line) as Case);

function gradeCase(c: Case) {
  const [doc, id] = c.step.split(".");
  const steps: readonly Step[] = (doc === "loan" ? loanFixture : gymFixture).steps;
  const step = steps.find((s): s is CheckStep => s.kind === "check" && s.id === id);
  if (!step) throw new Error(`No step ${c.step}`);
  const version = c.version ?? "first";
  const check = step[version];
  const question = c.ask === "followUp" ? check.followUp : c.ask === "outage" ? check.prismOutage : check;
  return grade({ ...c, question, version, isFollowUp: c.ask === "followUp" });
}

const results = cases.map((c) => ({ c, got: gradeCase(c) }));
const name = ({ step, version, ask, original }: Case) => [step, version, ask, `"${original}"`].filter(Boolean).join(" ");

test("the set is large enough and covers every verdict", () => {
  expect(cases.length).toBeGreaterThanOrEqual(80);
  expect(new Set(cases.map((c) => c.expect)).size).toBe(7);
});

test("no answer labelled not correct is passed", () => {
  const verdicts = [...new Set(cases.map((c) => c.expect))].sort();
  console.table(
    Object.fromEntries(
      verdicts.map((verdict) => {
        const rows = results.filter(({ c }) => c.expect === verdict);
        return [verdict, {
          answers: rows.length,
          agreed: rows.filter(({ got }) => got.verdict === verdict).length,
          "wrongly passed": rows.filter(({ got }) => verdict !== "correct" && got.verdict === "correct").length,
        }];
      }),
    ),
  );
  expect(results.filter(({ c, got }) => c.expect !== "correct" && got.verdict === "correct").map(({ c }) => name(c))).toEqual([]);
});

test.each(results.map(({ c, got }) => [name(c), c, got] as const))("%s", (_, c, got) => {
  expect(got.verdict).toBe(c.expect);
  expect(got.needs105b).toBe(c.needs105b ?? false);
});

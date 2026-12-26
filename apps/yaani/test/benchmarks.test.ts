import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { benchmarks } from "@/lib/benchmarks";
import { checkAnswer } from "../app/benchmarks/check";

const report = readFileSync(new URL("../../../docs/EVIDENCE.md", import.meta.url), "utf8");

test("language counts add up to the published totals and every test round is visible", () => {
  const { all, trials } = benchmarks(report);
  const n = (x: number) => x.toLocaleString("en-IN");
  expect(report).toContain(`## ${n(all.positive + all.negative)} labelled answers`);
  expect(report).toContain(`${n(all.unsafe)} of ${n(all.negative)}`);
  expect(report).toContain(`${n(all.passed)} of ${n(all.positive)}`);
  expect(trials).toHaveLength(report.match(/^### Round /gm)!.length + 1);
  expect(trials.at(-1)?.name).toBe("Said aloud");
  for (const row of trials) expect(row.passed + row.again + row.wrong).toBe(row.positive);
  expect(() => benchmarks(report.replace("| Hindi |", "| Unknown |"))).toThrow("Hindi");
});

test("the isolated loan exercise rejects guesses and conflicting answers, even with the right number", async () => {
  expect(await checkAnswer("Yes, I understood")).toBe("ack_only");
  expect(await checkAnswer("Maybe ₹1,000")).not.toBe("correct");
  expect(await checkAnswer("I guess the extra charge is around a thousand.")).not.toBe("correct");
  expect(await checkAnswer("₹500, no, ₹1,000")).not.toBe("correct");
  expect(await checkAnswer("₹500")).toBe("wrong");
  expect(await checkAnswer("₹1,000")).toBe("correct");
  expect(await checkAnswer("₹1,020")).toBe("correct");
  expect(await checkAnswer("₹1,021")).toBe("wrong");
  expect(await checkAnswer(" ".repeat(200) + "1000")).toBe("unclear");
});

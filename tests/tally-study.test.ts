import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, test } from "vitest";
import { studyFile, type Score } from "../apps/yaani/lib/impact";

const script = fileURLToPath(new URL("../scripts/tally-study.mjs", import.meta.url));
const run = (...args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
const one: Score = { credit: "incorrect", late: "unsure", cheaper: "correct", assisted: false, seconds: 9, correct: 1 };
const all: Score = { credit: "correct", late: "correct", cheaper: "correct", assisted: true, seconds: 4, correct: 3 };
const pair = { study: "yaani-loans-v2", language: "mr", order: "xy", before: one, after: all };
let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), "yaani-synthetic-")); });
afterEach(() => rmSync(dir, { recursive: true }));
function file(data: unknown, index = 1) {
  const path = join(dir, `private-${index}.json`);
  writeFileSync(path, typeof data === "string" ? data : JSON.stringify(data));
  return path;
}

test("reports paired outcomes, median times and assistance without printing individual exports", () => {
  const before = file(pair);
  expect(JSON.parse(run(before).stdout)).toMatchObject({
    study: "yaani-loans-v2", completedPairs: 1, order: { xy: 1, yx: 0 },
    before: { medianSeconds: 9, assisted: 0, topics: { late: { unsure: 1 } } },
    after: { medianSeconds: 4, assisted: 1, topics: { late: { correct: 1 } } },
    changeOutOfThree: { improved: 1, unchanged: 0, declined: 0 },
  });
  const reverse = file(studyFile("hi", "yx", all, one), 2);
  const even = run("--dropouts", "2", before, reverse);
  expect(even.status).toBe(0);
  expect(JSON.parse(even.stdout)).toMatchObject({
    completedPairs: 2, dropouts: 2, order: { xy: 1, yx: 1 }, unevenOrders: false,
    before: { medianSeconds: 6.5, assisted: 1 }, after: { medianSeconds: 6.5, assisted: 1 },
  });
  const odd = run(before, reverse, file({ ...pair, after: one }, 3));
  expect(JSON.parse(odd.stdout)).toMatchObject({
    completedPairs: 3, dropouts: null, unevenOrders: true, neededHelp: 2, independentBoth: 1,
    changeOutOfThree: { improved: 1, unchanged: 1, declined: 1 },
    before: { medianSeconds: 9, topics: { credit: { correct: 1, incorrect: 2, unsure: 0 }, late: { correct: 1, unsure: 2 }, cheaper: { correct: 3 } } },
  });
  expect(odd.stdout + odd.stderr).not.toMatch(/private-|language|times|yaani-synthetic/);
});

test("rejects v1 exports alone or mixed with v2, without a partial tally", () => {
  const old = file({ ...pair, study: "yaani-loans-v1" });
  const current = file(studyFile("en", "xy", one, all), 2);
  for (const paths of [[old], [current, old], [old, current]]) {
    const result = run(...paths);
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("yaani-loans-v2");
    expect(result.stderr).not.toMatch(/private-|yaani-synthetic/);
  }
});

test("rejects an entire batch on any invalid export, without echoing paths or contents", { timeout: 15_000 }, () => {
  const first = file(pair);
  for (const invalid of [
    "private-text", { ...pair, study: undefined }, { ...pair, study: "private-unknown" },
    { ...pair, language: "other" }, { ...pair, order: "xx" },
    { ...pair, name: "private-text" }, { ...pair, after: null }, { ...pair, before: undefined },
    ...[{ assisted: 1 }, { seconds: -1 }, { seconds: 2.5 }, { correct: 3 }, { late: "unknown" }, { answer: "private-text" }]
      .map(fields => ({ ...pair, before: { ...one, ...fields } })),
  ]) {
    const result = run(first, file(invalid, 2));
    expect(result.status).toBe(1);
    expect(result.stdout).toBe("");
    expect(result.stderr).toMatch(/^Input 2 /);
    expect(result.stderr).not.toMatch(/private-|yaani-synthetic/);
  }
});

test("one file cannot be counted twice, but identical anonymous outcomes can belong to different people", () => {
  const first = file(pair);
  expect(run(first, first).status).toBe(1);
  expect(run(first, file(pair, 2)).status).toBe(0);
  expect(run().status).toBe(1);
  expect(run("--dropouts", "-1", first).status).toBe(1);
});

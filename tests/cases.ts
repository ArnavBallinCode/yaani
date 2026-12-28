// The labelled answers, as data. A script can load them too, because nothing here needs the test runner.
import { readFileSync } from "node:fs";
import type { PrismResult } from "../packages/core/src/server";
import type { Verdict } from "../packages/core/src/types";

export interface Case {
  step: string;
  version?: "first" | "retry";
  ask?: "check" | "followUp" | "outage";
  original: string;
  lang: "en" | "hi" | "mr";
  english?: string;
  prism?: PrismResult;
  /** `not_correct` when any verdict but a pass will do. */
  expect: Verdict | "not_correct";
  note?: string;
}

export const cases = readFileSync(new URL("./grading.jsonl", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => line.trim())
  .map((line) => JSON.parse(line) as Case);

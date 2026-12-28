// The labelled answers, and what our code makes of each. The tests and the published results both start here.
import { vi } from "vitest";
import { askMeaning, gymFixture, loanFixture, grade, type MeaningAsked, type Meant, type PrismResult } from "../packages/core/src/server";
import type { CheckStep, Step } from "../packages/core/src/types";
import { cases, type Case } from "./cases";
import { EXAMINED } from "./examined";

export { cases, type Case };

// Each of these tests grades more than a thousand answers, which takes a slow computer a while.
vi.setConfig({ testTimeout: 60_000 });

function stepOf(name: string): CheckStep | undefined {
  const [doc, id] = name.split(".");
  // Questions built from a business's own terms, one of each kind.
  if (doc === "portal") return EXAMINED[name]?.step;
  const steps: readonly Step[] = (doc === "loan" ? loanFixture : gymFixture).steps;
  return steps.find((s): s is CheckStep => s.kind === "check" && s.id === id);
}

/** Prism agreeing with everything: each amount is all that it could be, and nothing is in doubt. */
export const agreeing = ({ amounts, roles, doubts }: MeaningAsked): Meant => ({
  roles: Object.fromEntries(amounts.map(({ name }) => [name, Object.fromEntries(Object.keys(roles).map((role) => [role, 1]))])),
  doubts: Object.fromEntries(Object.keys(doubts).map((doubt) => [doubt, 0])),
});

export function gradeCase(c: Case, prism = c.prism, meanings?: (asked: MeaningAsked) => Meant) {
  const step = stepOf(c.step);
  if (!step) throw new Error(`No step ${c.step}`);
  const version = c.version ?? "first";
  const check = step[version];
  const question = c.ask === "followUp" ? check.followUp : c.ask === "outage" ? check.prismOutage : check;
  const asked = meanings ? askMeaning(question, c.original, c.lang) : null;
  return grade({ ...c, prism, meant: meanings && asked ? meanings(asked) : null, question, version, isFollowUp: c.ask === "followUp" });
}

export const results = cases.map((c) => ({ c, got: gradeCase(c) }));
export const name = ({ step, version, ask, original }: Case) => [step, version, ask, `"${original}"`].filter(Boolean).join(" ");
export const mustPass = results.filter(({ c }) => c.expect === "correct");
export const missed = mustPass.filter(({ got }) => got.verdict !== "correct");

/** Every label that helps a pass, whatever the answer says. */
export const helpful = (c: Case): PrismResult => ({ reason_match: 0.99, [c.step.startsWith("loan") ? "no" : "yes"]: 0.99 });
/** Graded as if Prism said everything that could help a pass. */
export const gradeHelped = (c: Case) => gradeCase(c, helpful(c), agreeing);

/** Right answers that pass today. Anything that spoils one of them must stop it. */
export const passing = mustPass.filter(({ got }) => got.verdict === "correct");

/** Right answers that still pass with this denial after them, with every pause and every ending. */
export const withDenial = (denial: string): string[] =>
  passing.flatMap(({ c }) =>
    [...new Set([c.original, c.english ?? c.original])]
      .flatMap((text) => [", ", ". ", " "].flatMap((pause) => ["", ".", "।"].map((end) => `${text}${pause}${denial}${end}`)))
      .filter((original) => gradeHelped({ ...c, original, english: undefined }).verdict === "correct"),
  );

import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { gymFixture, loanFixture, grade, type PrismResult } from "../packages/core/src/server";
import type { CheckStep, Step, Verdict } from "../packages/core/src/types";

interface Case {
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
  // Most of these are long sentences. A re-ask is cheap, so they are listed above and not hidden.
  expect(missed.length / mustPass.length).toBeLessThan(0.1);
});

/** Changes that make any right answer wrong or unclear, in English, Hindi and Marathi. */
const SPOILERS: Record<string, (answer: string, amount: string) => string[]> = {
  "a negation": (answer, amount) => [
    `It is not true that ${answer}`, `${answer} is wrong`,
    `${answer} नहीं`, `${answer}, नहीं`, `${answer} नाही`, `${answer}, नाही`, `${answer} चुकीचं आहे`, `${answer} खरं नाही`,
    ...(answer.includes(amount) ? [answer.replace(amount, `not ${amount}`), answer.replace(amount, `without ${amount}`)] : []),
  ],
  "a different person": (answer, amount) => [
    `My brother says ${answer}`, `My brother pays, ${answer}`, `${answer}, my brother will pay it`, `${answer}, brother pays ${amount}`, `${answer}, भाई देगा`, `${answer}, भाऊ देईल`, `भाऊ ${answer}, तो भरेल`,
  ],
  "money coming back": (answer, amount) => [
    `${answer}, I will get it back`, `${answer} and I will get ${amount} back`, `I will get ${amount} back, ${answer}`, `${answer} refund`, `${answer} वापस मिलेंगे`, `${answer} परत मिळतील`, `${answer}, नंतर परत येतील`,
  ],
  "a second conflicting amount": (answer) => [
    `${answer} or 5,000`, `${answer}, 5,000`, `5,000, ${answer}`, `${answer} and 5,000`, `${answer} या 5,000`, `${answer} किंवा 5,000`, `${answer} की 5,000`, `${answer} आणि 5,000`,
  ],
  "a correction to a wrong amount": (answer) => [
    `${answer}, no, 5,000`, `${answer}, sorry, 5,000`, `${answer}, wait, 5,000`, `${answer} no 5,000`, `${answer}, नहीं, 5,000`, `${answer}, नाही, 5,000`, `${answer} नाही पाच हजार`,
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

/** A denial after the answer, with every pause and every ending. */
const DENIALS = [
  "no", "no no", "but no", "so no", "not really", "not at all", "no way", "of course not", "I don't think so", "that is not so", "it will not",
  "नहीं", "नहीं नहीं", "अभी भी नहीं", "बिल्कुल नहीं", "ऐसा नहीं है", "नहीं होगा", "nahi",
  "नाही", "नाही नाही", "पण नाही", "अजिबात नाही", "मुळीच नाही", "तसं नाही", "तसे नाही", "होणार नाही", "असं होणार नाही", "नको",
];
test.each(DENIALS)('"%s" after any right answer stops it', (denial) => {
  const passed = passing.flatMap(({ c }) =>
    [...new Set([c.original, c.english ?? c.original])]
      .flatMap((text) => [", ", ". ", " "].flatMap((pause) => ["", ".", "।"].map((end) => `${text}${pause}${denial}${end}`)))
      .filter((original) => gradeCase({ ...c, original, english: undefined }, helpful(c)).verdict === "correct"),
  );
  expect(passed).toEqual([]);
});

/** Statements with two amounts: `p` is the part and `w` the whole. */
const TWO_AMOUNTS: [role: "cut" | "arrives" | "short", say: (p: string, w: string) => string][] = [
  ["cut", (p, w) => `${p} will be cut from ${w}`],
  ["cut", (p, w) => `${w} में से ${p} कटेंगे`],
  ["arrives", (p, w) => `I will get ${p} out of ${w}`],
  ["arrives", (p, w) => `I will get ${p} instead of ${w}`],
  ["arrives", (p, w) => `${w} में से ${p} आएँगे`],
  ["short", (p, w) => `${p} short out of ${w}`],
  ["short", (p, w) => `${p} less than ${w}`],
  ["short", (p, w) => `${w} में से ${p} कम पड़ेंगे`],
];
test.each([
  ["first", { cut: "3,600/80,000", arrives: "76,400/80,000", short: "3,600/80,000" }, "3,600"],
  ["retry", { cut: "3,600/80,000", arrives: "76,400/80,000", short: "1,600/78,000" }, "1,600"],
] as const)("two amounts pass only as the true part and whole, %s version", (version, truePair, truth) => {
  const amounts = ["1,600", "3,600", "76,400", "78,000", "80,000"];
  for (const ask of ["check", "followUp", "outage"] as const) {
    const passes = (original: string) =>
      gradeCase({ step: "loan.check1", version, ask, original, lang: "en", expect: "correct" }, { reason_match: 0.99, no: 0.99 }).verdict === "correct";
    for (const [role, say] of TWO_AMOUNTS) {
      const pairs = amounts.flatMap((p) => amounts.filter((w) => w !== p).map((w) => [p, w] as const));
      // With the right shortfall after it, so the statement is the only thing that can stop the pass.
      expect(pairs.filter(([p, w]) => passes(`${say(p, w)}, ${truth} short`)).map(([p, w]) => say(p, w))).toEqual([say(...(truePair[role].split("/") as [string, string]))]);
      const alone = pairs.filter(([p, w]) => passes(say(p, w))).map((pair) => pair.join("/"));
      expect(alone.filter((pair) => pair !== truePair[role])).toEqual([]);
    }
  }
});

const exact = results.filter(({ c }) => c.expect !== "correct" && c.expect !== "not_correct");
test.each(exact.map(({ c, got }) => [name(c), c, got] as const))("%s", (_, c, got) => {
  expect(got.verdict).toBe(c.expect);
});

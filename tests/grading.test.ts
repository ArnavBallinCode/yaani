import { expect, test } from "vitest";
import { cases, gradeCase, gradeHelped, missed, mustPass, name, results, type Case } from "./grading-set";

test("the set is large enough and covers every verdict", () => {
  expect(cases.length).toBeGreaterThanOrEqual(60);
  expect(new Set(cases.map((c) => c.expect)).size).toBe(8);
});

test.each([
  ["as labelled", (c: Case) => gradeCase(c)],
  ["unavailable", (c: Case) => gradeCase({ ...c, prism: undefined })],
  ["matching every reason", (c: Case) => gradeCase(c, { reason_match: 0.99 })],
  ["helping every answer to pass", gradeHelped],
] as const)("no wrong answer passes with Prism %s", (_, gradeIt) => {
  const passed = cases.filter((c) => c.expect !== "correct" && gradeIt(c).verdict === "correct");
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

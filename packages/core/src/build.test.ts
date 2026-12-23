import { describe, expect, it } from "vitest";
import { readAmounts } from "./amounts";
import { buildClause, buildDoc, mismatchIn, CLAUSE_EVENTS, ClauseError, figuresIn, linesOf, tidyTerms, type Clause } from "./build";
import { grade } from "./grade";
import { LANGS, type CheckStep, type Lang } from "./types";

const TERMS = `1. Membership. The fee is Rs. 1,200 per month. A joining fee of Rs. 2,000 is payable once.
2. Term. The membership runs for a minimum of twelve (12) months.
3. Leaving. A member who leaves early must pay 25% of the fees for the remaining months.
4. Late payment. Rs. 350 is payable for every payment not received by its due date.
5. Advance. The advance is Rs. 50,000. A handling fee of Rs. 2,000 is deducted from the advance before it is paid out.
6. Card payments. A surcharge of 2.5% applies to card payments, up to a maximum of Rs. 5,000.`;

const lineWith = (words: string) => linesOf(TERMS).find((line) => line.includes(words))!;
const at = (words: string, value: number) => ({ line: lineWith(words), value });

const CLAUSES = {
  each_time: { kind: "each_time", event: "missed_payment", figures: { charge: at("Rs. 350", 350) } },
  repeats: { kind: "repeats", period: "month", figures: { price: at("per month", 1200), start: at("joining fee", 2000) } },
  leave_early: { kind: "leave_early", figures: { share: at("25%", 25), price: at("per month", 1200), term: at("(12) months", 12) } },
  cut_first: { kind: "cut_first", figures: { total: at("The advance is", 50_000), fee: at("handling fee", 2000) } },
  percent: { kind: "percent", figures: { share: at("surcharge", 2.5) } },
} satisfies Record<string, Clause>;
const all = Object.values(CLAUSES) as Clause[];
const doc = buildDoc({ id: "doc", company: "Test Co", terms: TERMS, clauses: all });
const checks = doc.fixture.steps.filter((step): step is CheckStep => step.kind === "check");
const numbers = (text: string) => readAmounts(text, "en").map(({ value }) => value);
const textOf = (key: string, lang: Lang) => doc.fixture.scripts[key]!.text[lang];

describe("reading terms", () => {
  it("keeps every sentence exactly as written, and does not stop at Rs. or a clause number", () => {
    expect(linesOf(TERMS).every((line) => TERMS.includes(line))).toBe(true);
    expect(linesOf("5. Late payment. Rs. 500 is payable. No. 7 applies!")).toEqual(["5. Late payment.", "Rs. 500 is payable.", "No. 7 applies!"]);
  });
  it("mends sentences that a PDF broke, and keeps headings apart", () => {
    expect(tidyTerms("FEES\r\nA fee of\u00a0 Rs. 500 is\npayable for set-\nup every\nRs. 100 owed.\n\n\nLATE FEES\nNone.")).toBe("FEES\nA fee of Rs. 500 is payable for set-up every Rs. 100 owed.\nLATE FEES\nNone.");
  });
  it.each([
    ["Rs. 1,500 per month", [["Rs. 1,500", 1500, "rupees"]]],
    ["twelve (12) months", [["(12) months", 12, "months"]]],
    ["for 2 years at 2.5 percent", [["2 years", 24, "months"], ["2.5 percent", 2.5, "percent"]]],
    ["within 5 days, 3 times", []],
    ["500 dollars", []],
  ])("finds the figures in %s", (line, expected) => {
    expect(figuresIn(line).map(({ text, value, unit }) => [text, value, unit])).toEqual(expected);
  });
});

describe("built questions", () => {
  it("works out every answer", () => {
    expect(checks.map(({ first, retry }) => [first.truth, retry.truth])).toEqual([
      [700, 1050], [5600, 8000], [2700, 1800], [48_000, 1400], [250, 625],
    ]);
  });

  it("says the same figures in every language", () => {
    for (const [key, { text }] of Object.entries(doc.fixture.scripts)) {
      const sorted = LANGS.map((lang) => [...new Set(text[lang].match(/\d[\d,.]*\d|\d/g))].sort().join(" "));
      expect(sorted, key).toEqual([sorted[0], sorted[0], sorted[0]]);
      expect(LANGS.every((lang) => !/undefined|NaN/.test(text[lang])), key).toBe(true);
    }
  });

  it("never says an answer before it is asked for", () => {
    checks.forEach(({ first, retry, reexplain }, i) => {
      for (const lang of LANGS) {
        const before = [textOf(`c${i + 1}.explain`, lang), textOf(first.question, lang)].join(" ");
        expect(numbers(before)).not.toContain(first.truth);
        expect(numbers([before, textOf(reexplain, lang), textOf(retry.question, lang)].join(" "))).not.toContain(retry.truth);
      }
    });
  });

  it("points only at words that occur once", () => {
    for (const { words } of Object.values(doc.fixture.pointers).flatMap((list) => list ?? [])) expect(TERMS.split(words)).toHaveLength(2);
    expect(Object.keys(doc.fixture.pointers)).toContain("c1.explain");
  });

  it("holds no answer in what the browser gets", () => {
    const { terms: _, ...rest } = doc.pub;
    expect(numbers(JSON.stringify(rest)).filter((value) => value > 12)).toEqual([]);
  });

  it("warns about a limit the question leaves out", () => {
    expect(buildClause(TERMS, CLAUSES.percent).warnings).toHaveLength(1);
    expect(buildClause(TERMS, CLAUSES.each_time).warnings).toEqual([]);
  });

  it("mentions tax that another sentence adds", () => {
    const with_ = (extra: string) => buildClause(`${TERMS}\n${extra}`, CLAUSES.each_time).warnings;
    expect(with_("Prices exclude 18% GST.")).toEqual([expect.stringContaining("tax on top")]);
    expect(with_("GST is included in all prices.")).toEqual([]);
  });
  it.each([
    ["Rs. 50 is payable for every day of delay.", "late_day", false],
    ["Rs. 50 is payable for every day of delay.", "missed_payment", true],
    ["Rs. 50 is payable for every payment not received by its due date.", "late_day", true],
    ["Rs. 50 is payable for every payment not received by its due date.", "missed_payment", false],
    ["Rs. 50 per day is charged after the due date.", "other", true],
  ] as const)("compares the clause with its own words: %s as %s", (line, event, isWrong) => {
    expect(mismatchIn({ kind: "each_time", event, figures: { charge: { line, value: 50 } } }) !== null).toBe(isWrong);
  });
  it.each([["Prices exclude 18% GST.", true], ["Interest is charged at 19% per annum.", true], ["A 10% discount applies.", true], ["A surcharge of 2.5% applies to card payments.", false], ["Foreclosure attracts a charge of 3% of the outstanding principal.", false]])("knows a charge from tax, interest and discounts: %s", (line, isWrong) => {
    const value = figuresIn(line)[0]!.value;
    expect(mismatchIn({ kind: "percent", figures: { share: { line, value } } }) !== null).toBe(isWrong);
  });
  it("does not take every fee for one that is cut first", () => {
    const total = { line: "The course costs Rs. 45,000.", value: 45_000 };
    expect(mismatchIn({ kind: "cut_first", figures: { total, fee: { line: "A fee of Rs. 1,500 is payable per attempt.", value: 1500 } } })).not.toBeNull();
    expect(Object.values(CLAUSES).map(mismatchIn)).toEqual([null, null, null, null, null]);
  });
  it("notices a yearly price called monthly", () => {
    const figures = { price: { line: "The plan is Rs. 999 per year.", value: 999 } };
    expect(mismatchIn({ kind: "repeats", period: "month", figures })).not.toBeNull();
    expect(mismatchIn({ kind: "repeats", period: "year", figures })).toBeNull();
  });

  it.each(CLAUSE_EVENTS)("has a full question for %s", (event) => {
    const { made } = buildClause(TERMS, { ...CLAUSES.each_time, event });
    for (const lang of LANGS) expect(new Set([made.explain, made.first, made.retry].map(({ text }) => text[lang])).size).toBe(3);
  });
});

describe("refusals", () => {
  const terms = "A charge of Rs. 5 applies. The fee is Rs. 1,000. The fee is Rs. 1,000. The term is 4 months. You pay 50% of the rest. A monthly price of Rs. 900 applies.";
  const has = (words: string, value: number) => ({ line: linesOf(terms).find((line) => line.includes(words))!, value });
  it.each([
    ["a figure that is not in the terms", { kind: "each_time", figures: { charge: { line: "Rs. 500 is payable.", value: 500 } } }],
    ["a value that its sentence does not have", { kind: "each_time", figures: { charge: { ...has("Rs. 5 ", 5), value: 500 } } }],
    ["a missing figure", { kind: "each_time", figures: {} }],
    ["an answer small enough to be heard as a count", { kind: "each_time", figures: { charge: has("Rs. 5 ", 5) } }],
    ["a sentence that appears twice", { kind: "each_time", figures: { charge: has("1,000", 1000) } }],
    ["two ideas with the same amount", { kind: "leave_early", figures: { share: has("50%", 50), price: has("900", 900), term: has("4 months", 4) } }],
  ] as [string, Clause][])("refuses %s", (_, clause) => {
    expect(() => buildClause(terms, clause)).toThrow(ClauseError);
  });
  it("refuses no clauses and the same clause twice", () => {
    const input = { id: "d", company: "C", terms: TERMS };
    expect(() => buildDoc({ ...input, clauses: [] })).toThrow(ClauseError);
    expect(() => buildDoc({ ...input, clauses: [CLAUSES.percent, CLAUSES.percent] })).toThrow(ClauseError);
  });
});

describe("grading built questions", () => {
  const ask = (check: CheckStep, version: "first" | "retry", original: string, lang: Lang) =>
    grade({ question: check[version], version, isFollowUp: false, original, lang, prism: { yes: 1, reason_match: 1 } }).verdict;
  const say = (value: number) => new Intl.NumberFormat("en-IN").format(value);
  const versions = checks.flatMap((check) => (["first", "retry"] as const).map((version) => ({ check, version, q: check[version] })));

  it("passes the right amount however it is written", () => {
    for (const { check, version, q } of versions) {
      for (const [text, lang] of [[say(q.truth), "en"], [`₹${say(q.truth)}`, "en"], [`I think it is ${say(q.truth)} rupees`, "en"], [`Rs ${q.truth}`, "mr"], [`${q.truth} रुपये`, "hi"], [`${q.truth} रुपये होंगे`, "hi"], [`${q.truth} रुपये`, "mr"]] as const) {
        expect(ask(check, version, text, lang), `${q.question}: ${text}`).toBe("correct");
      }
    }
  });

  it("never passes another amount the person may have in mind", () => {
    const figures = [350, 1200, 2000, 5600, 3600, 6000, 8000, 700, 1050, 2700, 1800, 10_800, 300, 7200, 50_000, 48_000, 49_400, 600, 1400, 250, 625, 10_000, 25_000, 5000];
    for (const { check, version, q } of versions) {
      for (const figure of figures.filter((value) => value !== q.truth)) expect(ask(check, version, say(figure), "en"), `${q.question}: ${figure}`).not.toBe("correct");
    }
  });

  it("never passes a right number with another meaning, or no number", () => {
    for (const { check, version, q } of versions) {
      const right = say(q.truth);
      for (const text of [
        "yes", "yes I understood", "ok", "I don't know", "how much?", `not ${right}`, `no ${right}`, `${right}? no`, `less than ${right}`, `more than ${right}`, `${right} each`, `${right} every month`,
        `${right} or ${say(q.truth * 2)}`, `${right}, no, ${say(q.truth * 2)}`, `is it ${right}?`, `not even ${right}`, `the discount is ${right}`, `they will give me back ${right}`, `my brother pays ${right}`, `${right} dollars less`, `twice ${right}`,
        `half of ${right}`, `${right} per day`, `I will not pay ${right}`, `${right} नहीं`, `${right} से कम`, `${right} percent`,
      ]) expect(ask(check, version, text, "en"), `${q.question}: ${text}`).not.toBe("correct");
    }
  });

  it("takes “I will pay” only where the person pays", () => {
    const [eachTime, , , cut] = checks;
    expect(ask(eachTime!, "first", "I will have to pay 700", "en")).toBe("correct");
    expect(ask(cut!, "first", "I will have to pay 48,000", "en")).toBe("unclear");
    expect(ask(cut!, "first", "48,000 will be charged", "en")).toBe("unclear");
  });
});

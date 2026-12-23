/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LANGS, type AmountQuestion, type CheckStep, type CheckVersion, type Script, type ServerFixture } from "../types";
import { exitFee, formatNumber, isCloseTo, locateQuote, monthlyInstalment, yearlyCostPercent } from "./calc";
import { publicDocs, publicLabels } from "./public";
import { commonScripts, gymFixture, loanFixture, resultHeadline, serverFixtures } from "./server";

const spec = readFileSync(new URL("../../../../docs/SPEC.md", import.meta.url), "utf8");
const fixtures: ServerFixture[] = Object.values(serverFixtures);
const publicOf = ({ id }: ServerFixture) => publicDocs[id as keyof typeof publicDocs];
const loan = loanFixture.facts;
const gym = gymFixture.facts;

const checksOf = (fixture: ServerFixture): CheckStep[] => fixture.steps.filter((step) => step.kind === "check");
const check = (fixture: ServerFixture, id: string): CheckStep => checksOf(fixture).find((step) => step.id === id)!;
const allChecks = fixtures.flatMap((fixture) => checksOf(fixture).map((step) => ({ fixture, step, name: `${fixture.id} ${step.id}` })));
const questionsOf = (version: CheckVersion): AmountQuestion[] => [version, version.followUp, version.prismOutage];

/** Every number in a text, in Latin or Devanagari digits, with commas removed. */
const numbersIn = (text: string): number[] =>
  (text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966)).replace(/(?<=\d),(?=\d)/g, "").match(/\d+/g) ?? []).map(Number);

const spoken = (fixture: ServerFixture, key: string): string => Object.values(fixture.scripts[key]!.text).join("\n");

/** Every script key a question can lead to. */
const keysOf = (version: CheckVersion): string[] =>
  questionsOf(version).flatMap((q) => [q.question, ...(q.nearMissReply ? [q.nearMissReply] : []), ...q.knownMistakes.map((m) => m.reply)]);

describe("figures", () => {
  it("recalculates the loan", () => {
    expect(monthlyInstalment(loan.amount.value, loan.interest.value, loan.months.value)).toBe(5258);
    expect(loan.instalment.value).toBe(5258);
    expect(loan.amount.value - loan.fee.value).toBe(loan.received.value);
    expect(loan.months.value * loan.instalment.value).toBe(loan.totalRepaid.value);
    expect(loan.totalRepaid.value).toBe(94644);
    expect(loan.totalCost.value).toBe(18244);
    expect(loan.yearlyCost.value).toBe(28.3);
  });

  it("finds a rate that is already known", () => {
    // With no fee, the yearly cost is just the interest rate.
    expect(yearlyCostPercent(80000, monthlyInstalment(80000, 22, 18), 18)).toBe(22);
  });

  it("recalculates the gym", () => {
    expect(gym.firstYearTotal.value).toBe(19000);
    expect(exitFee(1500, 12, 3, 50)).toBe(6750);
    expect(exitFee(1500, 12, 6, 50)).toBe(4500);
    expect(gym.exitFeeAfter3Months.value).toBe(6750);
    expect(gym.exitFeeAfter6Months.value).toBe(4500);
  });

  it("has the spec's truth for each check", () => {
    const truths = allChecks.map(({ name, step }) => [name, step.first.truth, step.retry.truth]);
    expect(truths).toEqual([
      ["udaan-loan-v1 check1", 3600, 1600],
      ["udaan-loan-v1 check2", 1000, 1500],
      ["dumroo-gym-v1 check1", 6750, 4500],
    ]);
  });

  it("formats in the Indian style", () => {
    expect(formatNumber(150000)).toBe("1,50,000");
  });
});

describe("terms and quotes", () => {
  it.each(fixtures)("$id terms are copied from the spec", (fixture) => {
    expect(spec).toContain("```\n" + fixture.terms + "\n```");
    expect(fixture.terms).toBe(publicOf(fixture).terms);
  });

  it.each(fixtures)("$id quotes match their place in the terms", (fixture) => {
    const quotes = [
      ...Object.values(fixture.facts).flatMap((fact) => fact.quotes),
      ...fixture.steps.flatMap((step) => (step.kind === "guess" ? [] : step.quotes)),
    ];
    expect(quotes.length).toBeGreaterThan(0);
    for (const quote of quotes) expect(fixture.terms.slice(quote.start, quote.end)).toBe(quote.text);
  });

  it.each(fixtures)("$id stated values appear in their own quote", (fixture) => {
    for (const fact of Object.values(fixture.facts)) {
      expect(fact.quotes.length).toBeGreaterThan(0);
      if (fact.kind === "stated") expect(numbersIn(fact.quotes.map((q) => q.text).join(" "))).toContain(fact.value);
    }
  });

  it("rejects a missing or repeated quote", () => {
    expect(() => locateQuote("a b a", "c")).toThrow("not in the terms");
    expect(() => locateQuote("a b a", "a")).toThrow("more than once");
    expect(() => locateQuote("a", "")).toThrow();
  });
});

describe("pointers", () => {
  const all = fixtures.flatMap((fixture) => Object.entries(fixture.pointers).flatMap(([key, pointers]) => pointers!.map((pointer) => ({ fixture, key, pointer }))));

  it("start from words that are said once in each language, and point at words in the terms", () => {
    for (const { fixture, key, pointer } of all) {
      expect(fixture.terms.split(pointer.words), key).toHaveLength(2);
      for (const lang of LANGS) {
        const at = typeof pointer.at === "string" ? pointer.at : pointer.at[lang];
        expect(fixture.scripts[key]!.text[lang], `${key} ${lang}`).toContain(at);
      }
    }
  });

  it("write sums that add up", () => {
    const sums = all.flatMap(({ key, pointer }) => LANGS.map((lang) => ({ note: pointer.note[lang], key })))
      .filter(({ note }) => note.includes("="));
    expect(sums.length).toBeGreaterThan(20);
    for (const { note, key } of sums) {
      const [, a, op, b, c] = /^([\d,]+) ([−+×÷]) ([\d,]+) = ([\d,]+)$/.exec(note)!;
      const [x, y, z] = [a, b, c].map((text) => Number(text!.replaceAll(",", ""))) as [number, number, number];
      expect({ "−": x - y, "+": x + y, "×": x * y, "÷": x / y }[op!], `${key}: ${note}`).toBe(z);
    }
  });

  it.each(allChecks)("$name never writes the retry answer before the retry", ({ fixture, step }) => {
    const after = new Set([step.finalAnswer, ...step.retry.knownMistakes.map(({ reply }) => reply)]);
    for (const [key, pointers] of Object.entries(fixture.pointers)) {
      if (after.has(key)) continue;
      for (const { note } of pointers!) expect(numbersIn(Object.values(note).join(" ")), key).not.toContain(step.retry.truth);
    }
  });
});

describe("public data", () => {
  it.each(fixtures)("$id shows no figure that its terms do not state", (fixture) => {
    const { terms, id, steps, ...rest } = publicOf(fixture);
    const shown = numbersIn(JSON.stringify([rest, steps.map((step) => step.label), publicLabels]));
    const stated = numbersIn(terms);
    expect(shown.filter((value) => !stated.includes(value))).toEqual([]);

    const answers = checksOf(fixture).flatMap((step) => [step.first, step.retry].flatMap((v) => v.acceptedAmounts));
    const everything = numbersIn(JSON.stringify(publicOf(fixture)));
    expect(everything.filter((value) => answers.includes(value) && !stated.includes(value))).toEqual([]);
  });

  it("carries no grading fields", () => {
    const fields = new Set<string>();
    JSON.stringify([publicDocs, publicLabels], (key, value) => (fields.add(key), value));
    for (const field of ["truth", "facts", "acceptedAmounts", "expectedYesNo", "rubric", "knownMistakes", "quotes", "headlines"]) {
      expect(fields).not.toContain(field);
    }
  });

  it("imports nothing but types", () => {
    const source = readFileSync(new URL("./public.ts", import.meta.url), "utf8");
    const imports = source.split("\n").filter((line) => /^\s*(import|export)\b.*from|import\(/.test(line));
    expect(imports).toEqual(['import type { PublicDoc, SampleId, Script } from "../types";']);
  });

  it.each(fixtures)("$id lists the same steps as the server", (fixture) => {
    const outline = (steps: readonly { id: string; kind: string }[]) => steps.map(({ id, kind }) => ({ id, kind }));
    expect(outline(publicOf(fixture).steps)).toEqual(outline(fixture.steps));
  });
});

describe("checks", () => {
  it.each(allChecks)("$name never says the retry answer before the retry", ({ fixture, step }) => {
    const before = fixture.steps.slice(0, fixture.steps.indexOf(step));
    const keys = [
      step.reexplain,
      ...keysOf(step.first),
      step.retry.question,
      step.retry.followUp.question,
      step.retry.prismOutage.question,
      ...(step.retry.followUp.nearMissReply ? [step.retry.followUp.nearMissReply] : []),
      ...before.flatMap((s) => {
        if (s.kind === "guess") return [s.question];
        if (s.kind === "reveal") return [s.right, s.wrong];
        if (s.kind === "explain") return [s.script];
        return [s.reexplain, s.finalAnswer, ...keysOf(s.first), ...keysOf(s.retry)];
      }),
    ];
    for (const key of keys) expect(numbersIn(spoken(fixture, key)), key).not.toContain(step.retry.truth);
  });

  it.each(allChecks)("$name re-explains with the first answer, in digits only", ({ fixture, step }) => {
    const text = spoken(fixture, step.reexplain);
    expect(numbersIn(text)).toContain(step.first.truth);
    // Spelled-out amounts would slip past the digit check above.
    expect(text).not.toMatch(/hundred|thousand|हज़ार|हजार|सौ|शे(?![\p{L}\p{M}])/u);
    expect(numbersIn(spoken(fixture, step.finalAnswer))).toContain(step.retry.truth);
  });

  it("does not say the answers that need a rule applied before asking", () => {
    for (const [fixture, id] of [[loanFixture, "check2"], [gymFixture, "check1"]] as const) {
      const { truth } = check(fixture, id).first;
      for (const step of (fixture as ServerFixture).steps) {
        if (step.kind === "explain") expect(numbersIn(spoken(fixture, step.script))).not.toContain(truth);
      }
    }
  });

  it.each(allChecks)("$name keeps accepted, near-miss and mistaken amounts apart", ({ step }) => {
    for (const question of [step.first, step.retry].flatMap(questionsOf)) {
      expect(question.acceptedAmounts).toContain(question.truth);
      const others = [...question.quotedAmounts, ...question.nearMissAmounts, ...question.knownMistakes.map((m) => m.amount)];
      for (const accepted of question.acceptedAmounts) {
        for (const other of others) expect(isCloseTo(other, accepted), `${other} against ${accepted}`).toBe(false);
      }
    }
  });

  it.each(allChecks)("$name accepts only its own amount on a retry, follow-up or outage", ({ step }) => {
    const { first, retry } = step;
    for (const question of [first.followUp, first.prismOutage]) expect(question.acceptedAmounts).toEqual([first.truth]);
    for (const question of questionsOf(retry)) expect(question.acceptedAmounts).toEqual([retry.truth]);
    expect([retry.followUp.rubric, retry.prismOutage.rubric, first.prismOutage.rubric]).toEqual([null, null, null]);
  });

  it.each(allChecks)("$name lists the rupee amounts its questions quote", ({ fixture, step }) => {
    for (const question of [step.first, step.retry].flatMap(questionsOf)) {
      const quoted = numbersIn(fixture.scripts[question.question]!.text.en).filter((value) => value >= 100);
      expect(question.quotedAmounts).toEqual(expect.arrayContaining(quoted));
    }
  });

  it("has the spec's amounts and yes/no for loan check 1", () => {
    const { first, retry } = check(loanFixture, "check1");
    expect(first).toMatchObject({ kind: "situation", expectedYesNo: "no", acceptedAmounts: [3600, 76400], quotedAmounts: [80000] });
    expect(first.followUp.nearMissAmounts).toEqual([76400]);
    expect(retry).toMatchObject({ expectedYesNo: "no", acceptedAmounts: [1600], nearMissAmounts: [76400], quotedAmounts: [78000] });
  });

  it("has the spec's known mistakes", () => {
    const { first, retry } = check(loanFixture, "check2");
    expect(first.knownMistakes.map((m) => m.amount)).toEqual([500, 10516]);
    expect(retry.knownMistakes.map((m) => m.amount)).toEqual([500, 1000, 15774]);
    expect(check(gymFixture, "check1").first.expectedYesNo).toBe("yes");
  });
});

describe("scripts", () => {
  const groups: [string, Readonly<Record<string, Script>>][] = [
    ["common", commonScripts],
    ["public labels", publicLabels],
    ...fixtures.flatMap((f): [string, Readonly<Record<string, Script>>][] => [
      [`${f.id} scripts`, f.scripts],
      [`${f.id} headlines`, f.headlines],
      [`${f.id} fact labels`, Object.fromEntries(Object.entries(f.facts).map(([key, fact]) => [key, fact.label]))],
      [`${f.id} public steps`, Object.fromEntries(publicOf(f).steps.map((step) => [step.id, step.label]))],
      [`${f.id} public text`, { title: publicOf(f).title, offer: publicOf(f).offer }],
    ]),
  ];

  it("covers English, Hindi and Marathi", () => expect(LANGS).toEqual(["en", "hi", "mr"]));

  it.each(groups)("%s: every key has every language, with the same figures", (_, scripts) => {
    for (const [key, script] of Object.entries(scripts)) {
      expect(Object.keys(script.text).sort(), key).toEqual([...LANGS].sort());
      for (const lang of LANGS) expect(script.text[lang].trim(), `${key} ${lang}`).not.toBe("");
      for (const lang of ["hi", "mr"] as const) expect(script.text[lang], key).toMatch(/[\u0900-\u097f]/);
      const figures = LANGS.map((lang) => [...new Set(numbersIn(script.text[lang]))].sort((a, b) => a - b));
      for (const other of figures) expect(other, key).toEqual(figures[0]);
      expect(script.reviewed, key).toBe(false);
    }
  });

  it("matches every line in the spec's script table", () => {
    const all: Record<string, Script> = { ...loanFixture.scripts, ...commonScripts };
    const table = spec.slice(spec.indexOf("### Scripts"), spec.indexOf("### Marathi scripts"));
    const rows = [...table.matchAll(/^\| `([^`]+)` \| (.+?) \| (.+?) \|$/gm)];
    expect(rows).toHaveLength(11);
    for (const [, key, en, hi] of rows) expect(all[key!]?.text, key).toMatchObject({ en, hi });
    const marathi = spec.slice(spec.indexOf("### Marathi scripts"), spec.indexOf("**Marathi amounts to read:**"));
    const marathiRows = [...marathi.matchAll(/^\| `([^`]+)` \| (.+?) \|$/gm)];
    expect(marathiRows).toHaveLength(11);
    for (const [, key, mr] of marathiRows) expect(all[key!]?.text.mr, key).toBe(mr);
  });

  it("matches the spec's known-mistake replies", () => {
    for (const key of ["loan.check1_mistake_full_amount", "loan.check2_mistake_one_charge", "loan.check2_mistake_instalments"] as const) {
      expect(spec).toContain(`"${loanFixture.scripts[key].text.en}"`);
    }
  });
});

describe("result headline", () => {
  it.each([
    [80000, "expected_more", "You expected ₹3,600 more than you'll get. Now you know before signing."],
    [200000, "expected_more", "You expected ₹1,23,600 more than you'll get. Now you know before signing."],
    [70000, "expected_less", "You expected ₹6,400 less than you'll get. Now you know before signing."],
    [76400, "right", "You read this one correctly. This loan costs you ₹18,244 in total."],
    [75000, "expected_less", "You expected ₹1,400 less than you'll get. Now you know before signing."],
    [76000, "right", "You read this one correctly. This loan costs you ₹18,244 in total."],
    [null, "no_number", "This loan costs you ₹18,244 in total."],
    [Number.NaN, "no_number", "This loan costs you ₹18,244 in total."],
  ])("loan guess %s", (guess, expected, en) => {
    const result = resultHeadline(loanFixture, guess);
    expect(result.case).toBe(expected);
    expect(result.text.en).toBe(en);
    expect(numbersIn(result.text.hi)).toEqual(numbersIn(en));
    expect(numbersIn(result.text.mr)).toEqual(numbersIn(en));
  });

  it.each([
    [18000, "expected_less", "You expected to pay ₹1,000 less than you will in the first year. Now you know before joining."],
    [20000, "expected_more", "You expected to pay ₹1,000 more than you will in the first year. Now you know before joining."],
    [19000, "right", "You read this one correctly. The first year costs you ₹19,000 in total."],
    [null, "no_number", "The first year costs you ₹19,000 in total."],
  ])("gym guess %s", (guess, expected, en) => {
    const result = resultHeadline(gymFixture, guess);
    expect(result.case).toBe(expected);
    expect(result.text.en).toBe(en);
    expect(numbersIn(result.text.hi)).toEqual(numbersIn(en));
    expect(numbersIn(result.text.mr)).toEqual(numbersIn(en));
  });
});

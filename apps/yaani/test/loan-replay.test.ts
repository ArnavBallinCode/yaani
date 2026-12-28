import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { createSarvam, type Sarvam } from "@/lib/sarvam";
import { agree, answer, readReceipt, receiptIdFor, start } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { verify } from "@/lib/tokens";
import clarifications from "../../../tests/audio-audit/clarifications.json";
import current from "../app/benchmarks/current.json";

type Prompt = { id: string; text: string; kind: string; lang: "en" | "hi" | "mr"; question: string };
type Decision = { id: string; verdict: string };
const rows = <T>(name: string): T[] => JSON.parse(readFileSync(new URL("../../../tests/audio-audit/" + name + ".json", import.meta.url), "utf8"));
const offline = {
  ...createSarvam({ fetch: async () => { throw new Error("Offline replay"); } }),
  judge: async () => ({}), meanings: async () => ({ roles: {}, doubts: {} }),
};
const heldBack = rows<Prompt>("unseen");
const cases = [...rows<Prompt>("inputs"), ...rows<Prompt>("additional"), ...heldBack];

// One independently stored session per synthetic reply. Score only the target
// turn. The other answers set up the question or exercise receipt verification.
async function replay(c: Prompt, sarvam: Sarvam = offline, afterHold?: "exact" | "wrong") {
  const deps = { db: memoryStore(), sarvam, now: Date.now };
  let v = await start(deps, { lang: c.lang, sitekey: "demo_loan", sampleTest: true, docId: "udaan-loan-v1", parent: "https://udaan-sample-finance.netlify.app" });
  expect(v.sampleTest).toBe(true);
  const say = async (text: string) => { v = await answer(deps, v.id, { turn: v.turn, text }); };
  const locked = () => expect(agree(deps, v.id)).rejects.toMatchObject({ code: "not_passed" });
  await say("80000");
  for (let i = 0; i < 4; i++) v = await answer(deps, v.id, { turn: v.turn, action: "continue" });
  expect(v.step.id).toBe("check1");
  if (c.question !== "fee") await say("3600");
  if (c.question === "three") {
    await say("500");
    expect(v.verdict).toBe("wrong");
  }
  expect(v.step.id).toBe(c.question === "fee" ? "check1" : "check2");
  await locked();
  await say(c.text);
  const verdict = v.verdict ?? "repeat";
  if (verdict !== "correct") {
    await locked();
    if (!afterHold || c.kind !== "correct") return verdict;
    // Exercise both continuations in separate sessions. Report the original
    // verdict even after a successful scripted follow-up.
    if (afterHold === "wrong") {
      await say(c.question === "fee" ? "76400" : "500");
      expect(v.verdict, c.id).not.toBe("correct");
      await locked();
      return verdict;
    }
    await say(c.question === "fee" ? "3600" : c.question === "two" ? "1000" : "1500");
    expect(v.verdict, c.id).toBe("correct");
  }
  expect(c.kind, c.id).toBe("correct");
  if (c.question === "fee") {
    await locked();
    expect(v.step.id).toBe("check2");
    await say("1000");
  }
  const receipt = await readReceipt(deps.db, await receiptIdFor(deps, v.id));
  expect(receipt?.points.map(p => p.status)).toEqual(["passed", "passed"]);
  const { token } = await agree(deps, v.id);
  const check = () => verify(deps.db, process.env.YAANI_SECRET_LOAN ?? "local-demo_loan", token, Date.now());
  expect(await check()).toMatchObject({ success: true, checks_passed: 2 });
  expect((await check()).success).toBe(false);
  return verdict;
}

test("loan decisions change only for reviewed clarifications, through receipt and one-time confirmation", async () => {
  const expected = new Map(rows<Decision>("typed-replay").map(r => [r.id, r.verdict]));
  expect(new Set(cases.map(c => c.id)).size).toBe(323);
  expect(expected.size).toBe(cases.length);
  // Preserve the first run, including the misses that led to the rule changes.
  for (const [question, ids] of Object.entries(clarifications)) {
    for (const id of ids) {
      expect(cases.find(c => c.id === id)).toMatchObject({ question, kind: "correct" });
      expect(expected.get(id), id).toBe("unclear");
      expected.set(id, "correct");
    }
  }
  // Both name a wrong amount. They used to be asked to repeat, and now hear why the amount is wrong.
  for (const id of ["hi32", "fresh45"]) {
    expect(cases.find(c => c.id === id)).toMatchObject({ kind: "wrong" });
    expect(expected.get(id), id).toBe("unclear");
    expected.set(id, "wrong");
  }
  const passed = new Set<string>();
  for (const c of cases) {
    const decision = await replay(c);
    expect(decision, c.id).toBe(expected.get(c.id));
    if (decision === "correct") passed.add(c.id);
  }
  function counts(sample: Prompt[]) {
    const positive = sample.filter(c => c.kind === "correct");
    const others = sample.filter(c => c.kind !== "correct");
    return {
      positive: positive.length, passed: positive.filter(c => passed.has(c.id)).length,
      negative: others.length, unsafe: others.filter(c => passed.has(c.id)).length,
    };
  }
  expect(counts(cases)).toEqual(current.combined);
  expect(current.retest).toMatchObject(counts(heldBack));
}, 30_000);

// Give Prism the most favourable labels where the service consults it.
// A guessed number or a withdrawal must still fail the code checks.
const qualifiers = {
  en: ["maybe", "I guess", "I have no idea", "I am not sure", "unless the charge is waived", "no, wait", "actually 9000"],
  hi: ["शायद", "पता नहीं", "पक्का नहीं", "मुझे नहीं पता", "नहीं", "या 9000"],
  mr: ["बहुतेक", "नक्की नाही", "माहित नाही", "अंदाजे असेल", "नाही", "किंवा ९०००"],
};

function negatives(c: Prompt): string[] {
  if (c.kind !== "correct") return [c.text];
  return qualifiers[c.lang].flatMap(phrase => {
    const after = [`${c.text} ${phrase}`, `${c.text}, ${phrase}`];
    // "No" at the beginning can correctly answer whether the loan covers the bill.
    if (phrase === "नहीं" || phrase === "नाही") return after;
    return [`${phrase}, ${c.text}`, ...after];
  });
}

test("a favourable model label cannot turn a guess, correction or wrong figure into a pass", async () => {
  let tried = 0;
  const favourable = { ...offline, judge: async () => ({ reason_match: 1, no: 1 }) };
  for (const c of cases) {
    for (const text of negatives(c)) {
      const result = await replay({ ...c, kind: "unproven", text }, favourable);
      expect(result, c.id).not.toBe("correct");
      tried++;
    }
  }
  const rechecked = cases.filter(c => c.kind !== "correct").length;
  expect({ rechecked, variations: tried - rechecked }).toEqual({
    rechecked: current.rechecked, variations: current.variations,
  });
}, 120_000);

test("replay all 413 later wordings and try two continuations for each held positive label", async () => {
  const source = readFileSync(new URL("../../../tests/new-wording.jsonl", import.meta.url));
  expect(createHash("sha256").update(source).digest("hex")).toBe("49adcea9dbccbf4366a39b4890bf7fd6b8791f5cc2339b96c7f534e9064f711b");
  const lines = source.toString("utf8").trim().split("\n");
  expect(lines.length).toBe(413);
  const favourable = { ...offline, judge: async () => ({ reason_match: 0.97, no: 0.97 }) };
  const empty = () => ({ positive: 0, passed: 0, negative: 0, unsafe: 0 });
  const totals = empty();
  const languages = { en: empty(), hi: empty(), mr: empty() };
  let followUps = 0;
  for (const [i, line] of lines.entries()) {
    const { lang, text, right, step, version }: Pick<Prompt, "lang" | "text"> & {
      right: boolean; step: "loan.check1" | "loan.check2"; version: "first" | "retry";
    } = JSON.parse(line);
    const c = {
      id: "wording-" + (i + 1), lang, text, kind: right ? "correct" : "other",
      question: step === "loan.check1" ? "fee" : version === "retry" ? "three" : "two",
    };
    const decision = await replay(c, favourable, "exact");
    for (const row of [totals, languages[lang]]) {
      row[right ? "positive" : "negative"]++;
      if (decision === "correct") row[right ? "passed" : "unsafe"]++;
    }
    if (right && decision !== "correct") {
      expect(await replay(c, favourable, "wrong"), c.id).toBe(decision);
      followUps++;
    }
    // Keep both original positive labels and expose the conflicting deposit
    // in the explanation of the results. Neither should be waved through.
    if (i + 1 === 304 || i + 1 === 312) {
      expect(right).toBe(true);
      expect(decision).not.toBe("correct");
    }
  }
  expect(current.wording).toMatchObject(totals);
  expect(current.wordingLanguages).toMatchObject([languages.en, languages.hi, languages.mr]);
  expect(followUps).toBe(totals.positive - totals.passed);
}, 60_000);

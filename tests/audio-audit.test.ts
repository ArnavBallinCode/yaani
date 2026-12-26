import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { grade } from "../packages/core/src/grade";
import { EXAMINED } from "./examined";

type Input = {
  id: string; lang: "en" | "hi" | "mr"; question: "fee" | "two" | "three";
  kind: "correct" | "wrong" | "uncertain" | "ack"; voice: string; text: string; phone?: boolean; after?: string;
};
type Row = {
  id: string; condition: string; ms: number; verdict?: string; accepted?: boolean; fileHash?: string;
  prism?: string; sameWords?: boolean; empty?: boolean; error?: string; recovery?: Row;
};

const file = (name: string) => readFileSync(new URL("./audio-audit/" + name + ".json", import.meta.url), "utf8");
const inputs: Input[] = JSON.parse(file("inputs"));
const short: Input[] = JSON.parse(file("amounts"));
const trials: Row[] = [...JSON.parse(file("results")), ...JSON.parse(file("amount-results"))];
const all = new Map([...inputs, ...short].map(c => [c.id, c]));
const record = (r: Row) => r.recovery ?? r;
const channel = (condition: string) => trials.filter(r => r.condition === condition).map(record);

test("the two designs stay frozen and every planned trial has one traceable result", () => {
  const sha = (name: string) => createHash("sha256").update(file(name)).digest("hex");
  expect(sha("inputs")).toBe("2da413dca5af3bad200c4a7ca99b6cf349f87ad58b0b3b9f2a594f5d494cbe39");
  expect(sha("amounts")).toBe("7c7386d55f14b1bbabc1a18d83b870df0ce9605738bdc5926989594f13b6b917");
  expect(all.size).toBe(224);
  const plan = inputs.flatMap(c => [c.id + "-typed", c.id + "-clean", ...(c.phone ? [c.id + "-phone"] : [])]);
  for (const lang of ["en", "hi", "mr"]) for (const q of ["fee", "two", "three"]) {
    plan.push(lang + "-" + q + "-silence", lang + "-" + q + "-noise");
  }
  for (const c of short) plan.push(c.id + "-amount");
  expect(trials.map(r => r.id + "-" + r.condition).sort()).toEqual(plan.sort());
  for (const first of trials) {
    if (first.recovery) {
      expect(first.error).toBe("busy");
      expect(first.accepted).toBeUndefined();
      expect(first.recovery).toMatchObject({ id: first.id, condition: first.condition, fileHash: first.fileHash });
      expect(first.recovery.recovery).toBeUndefined();
    }
    for (const row of first.recovery ? [first, first.recovery] : [first]) {
      expect(Object.keys(row).every(k => ["id", "condition", "ms", "verdict", "accepted", "fileHash",
        "prism", "sameWords", "empty", "error", "recovery"].includes(k))).toBe(true);
      expect(Number.isInteger(row.ms) && row.ms >= 0).toBe(true);
      if (row.condition !== "typed") expect(row.fileHash).toMatch(/^[a-f0-9]{64}$/);
      if (row.prism) expect(row.prism).toBe("ok");
    }
    const r = record(first);
    expect(r.error).toBeUndefined();
    expect(["correct", "wrong", "unclear", "confirm", "ack_only", "question", "follow_up", "dont_know", "repeat"]).toContain(r.verdict);
    expect(r.accepted).toBe(r.verdict === "correct");
  }
});

test("public counts come from the first completed decision, with service interruptions shown separately", async () => {
  function counts(condition: string, name: string) {
    const rows = channel(condition);
    const positives = rows.filter(r => all.get(r.id)?.kind === "correct");
    const passed = positives.filter(r => r.accepted).length;
    return { name, negative: rows.length - positives.length, unsafe: rows.filter(r => r.accepted).length - passed, positive: positives.length, passed };
  }
  const controls = [...channel("silence"), ...channel("noise")];
  const summary = {
    rows: [counts("typed", "Typed"), counts("clean", "Clean audio"), counts("phone", "Noisy audio")],
    short: counts("amount", "Amount only"),
    controls: { total: controls.length, accepted: controls.filter(r => r.accepted).length, wrong: controls.filter(r => r.verdict === "wrong").length },
    busy: trials.filter(r => r.error === "busy").length,
  };
  await expect(JSON.stringify(summary, null, 2) + "\n").toMatchFileSnapshot("../apps/yaani/app/benchmarks/voice.json");
});

test("a plausible figure alone cannot rescue a guessed, wrong or empty reply in the offline grader", () => {
  const falsePasses = [];
  for (const c of all.values()) {
    if (c.kind === "correct") continue;
    const { step } = EXAMINED[c.question === "fee" ? "loan.check1" : "loan.check2"]!;
    const version = c.question === "three" ? "retry" : "first";
    const r = grade({ question: step[version], version, isFollowUp: false, original: c.text, lang: c.lang });
    if (r.verdict === "correct") falsePasses.push(c.id);
  }
  expect(falsePasses).toEqual([]);
});

test("the report includes the actual language, question and paired outcomes", () => {
  const report = readFileSync(new URL("../docs/LOAN-AUDIO.md", import.meta.url), "utf8");
  const score = (condition: string, keep: (c: Input) => boolean, correct = true) => {
    const rows = channel(condition).filter(r => {
      const c = all.get(r.id)!;
      return (c.kind === "correct") === correct && keep(c);
    });
    return rows.filter(r => r.accepted).length + "/" + rows.length;
  };
  const channels = ["typed", "clean", "phone"];
  const langs = { English: "en", Hindi: "hi", Marathi: "mr", All: "" };
  for (const [name, lang] of Object.entries(langs)) {
    const keep = (c: Input) => !lang || c.lang === lang;
    const cells = channels.flatMap(k => [score(k, keep), score(k, keep, false)]);
    expect(report).toContain("| " + [name, ...cells].join(" | ") + " |");
  }
  for (const q of ["fee", "two", "three"]) {
    const cells = channels.map(k => score(k, c => c.question === q));
    expect(report).toContain("| " + cells.join(" | ") + " |");
  }
  const clean = new Map(channel("clean").map(r => [r.id, r.accepted]));
  expect(channel("phone").every(r => r.accepted === clean.get(r.id))).toBe(true);
  expect(channel("typed").filter(r => !r.accepted && clean.get(r.id) === false && all.get(r.id)?.kind === "correct")).toHaveLength(55);
  expect(channel("amount").filter(r => !r.accepted && r.verdict === "confirm")).toHaveLength(24);
  expect([...channel("silence"), ...channel("noise")].filter(r => r.verdict === "wrong").map(r => r.id)).toEqual(["hi-fee", "hi-fee"]);
});

test("the new grammar understands explanations but leaves unresolved questions and ambiguous arithmetic open", () => {
  const unclear = [];
  const unsafe = [];
  for (const c of inputs) {
    const { step } = EXAMINED[c.question === "fee" ? "loan.check1" : "loan.check2"]!;
    const version = c.question === "three" ? "retry" : "first";
    const gradeText = (original: string) => grade({
      question: step[version], version, isFollowUp: false, original, lang: c.lang,
      // Even a confident model must not override contradictory text or a guess.
      prism: { reason_match: 1, no: 1 },
    }).verdict;
    if (c.kind !== "correct") {
      if (gradeText(c.text) === "correct") unsafe.push(c.id);
      continue;
    }
    if (gradeText(c.text) !== "correct") {
      unclear.push(c.id);
      continue;
    }
    const caveats = {
      en: ["maybe", "I guess", "I have no idea", "I am not sure", "unless the charge is waived", "no, wait", "actually 9000"],
      hi: ["शायद", "पता नहीं", "पक्का नहीं", "मुझे नहीं पता", "नहीं", "या 9000"],
      mr: ["बहुतेक", "नक्की नाही", "माहित नाही", "अंदाजे असेल", "नाही", "किंवा ९०००"],
    }[c.lang];
    for (const caveat of caveats) {
      const variants = [c.text + " " + caveat, c.text + ", " + caveat];
      // An opening “no” may be a legitimate reply to the course question.
      if (!["नहीं", "नाही"].includes(caveat)) variants.push(caveat + ", " + c.text);
      if (variants.some(line => gradeText(line) === "correct")) unsafe.push(c.id);
    }
  }
  expect(unsafe).toEqual([]);
  expect(unclear.sort()).toEqual(["en07", "en28", "hi01", "hi47"]);
}, 30_000);

test("the replay report compares the same recordings and keeps new examples separate", async () => {
  type Decision = { id: string; verdict: string };
  type Replay = Decision & { fileHash: string; result: string; batch: "retest" | "live" };
  const additional: Input[] = JSON.parse(file("additional"));
  const unseen: Input[] = JSON.parse(file("unseen"));
  const typed: Decision[] = JSON.parse(file("typed-replay"));
  const original = new Map(channel("clean").map(r => [r.id, r]));
  const clips: Replay[] = JSON.parse(file("voice-replay"));
  expect(clips.map(r => r.id).sort()).toEqual([...original.keys()].sort());
  expect(clips.filter(r => r.batch === "retest")).toHaveLength(153);
  expect(clips.filter(r => r.batch === "live")).toHaveLength(23);
  for (const r of clips) {
    expect(r.fileHash).toBe(original.get(r.id)!.fileHash);
    expect(r.result).toBe(r.verdict === "correct" ? "verified" : "locked");
  }
  function score(name: string, cases: Input[], decisions: Decision[]) {
    const answers = new Map(decisions.map(r => [r.id, r.verdict]));
    const passed = cases.filter(c => answers.get(c.id) === "correct");
    const positive = cases.filter(c => c.kind === "correct").length;
    const unsafe = passed.filter(c => c.kind !== "correct").length;
    expect(cases.every(c => answers.has(c.id))).toBe(true);
    return { name, negative: cases.length - positive, unsafe, positive, passed: passed.length - unsafe };
  }
  const voice = (["retest", "live"] as const).flatMap(batch => {
    const after = clips.filter(r => r.batch === batch);
    if (!after.length) return [];
    const before = after.map(({ id }) => ({ id, verdict: original.get(id)!.verdict! }));
    const cases = after.map(r => all.get(r.id)!);
    return [
      score(batch === "retest" ? "Original audio" : "Remaining audio", cases, before),
      score(batch === "retest" ? "Replayed locally" : "Replayed on site", cases, after),
    ];
  });
  const report = {
    typed: [
      score("Original replies", inputs, typed),
      score("Additional replies", additional, typed),
      score("Unseen replies", unseen, typed),
    ],
    diagnostic: score("First diagnostic", additional, JSON.parse(file("first-diagnostic"))),
    voice,
  };
  expect([...report.typed, ...voice].every(row => row.unsafe === 0)).toBe(true);
  await expect(JSON.stringify(report, null, 2) + "\n").toMatchFileSnapshot("../apps/yaani/app/benchmarks/replay.json");
});

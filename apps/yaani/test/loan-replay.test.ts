import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { createSarvam } from "@/lib/sarvam";
import { agree, answer, readReceipt, receiptIdFor, start } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { verify } from "@/lib/tokens";
import clarifications from "../../../tests/audio-audit/clarifications.json";

type Prompt = { id: string; text: string; kind: string; lang: string; question: string };
type Decision = { id: string; verdict: string };
const rows = <T>(name: string): T[] => JSON.parse(readFileSync(new URL("../../../tests/audio-audit/" + name + ".json", import.meta.url), "utf8"));
const sarvam = { ...createSarvam({ fetch: async () => { throw new Error("Offline replay"); } }), judge: async () => ({}) };

// One independently stored session per synthetic reply. Score only the target
// turn. The other answers set up the question or exercise receipt verification.
async function replay(c: Prompt) {
  const deps = { db: memoryStore(), sarvam, now: Date.now };
  let v = await start(deps, { lang: c.lang, sitekey: "demo_loan", docId: "udaan-loan-v1", parent: "https://udaan-sample-finance.netlify.app" });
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
    return verdict;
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
  const cases = ["inputs", "additional", "unseen"].flatMap(name => rows<Prompt>(name));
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
  for (const c of cases) expect(await replay(c), c.id).toBe(expected.get(c.id));
}, 30_000);

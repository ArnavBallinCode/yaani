import { describe, expect, test, vi } from "vitest";
import { LANGS, publicDocs } from "@yaani/core";
import { commonScripts, serverFixtures, type PrismResult } from "@yaani/core/server";
import { isSample, sampleDoc } from "@/lib/docs";
import { lineFor } from "@/lib/engine";
import { resultsFor } from "@/lib/results";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import { agree, answer, clipAllowed, readReceipt, receiptIdFor, ServiceError, start, type Deps, type Input } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { termsHash, verify } from "@/lib/tokens";
import { MOUTH_FPS, type View } from "@/lib/view";

const ORIGIN = "https://udaan-sample-finance.netlify.app";
const audio = new Blob(["sound"], { type: "audio/webm" });

interface Setup {
  hears?: string[];
  english?: string;
  prism?: PrismResult;
  prismDown?: boolean;
  voiceDown?: boolean;
}

function setup({ hears = [], english, prism = {}, prismDown, voiceDown }: Setup = {}) {
  let clock = Date.parse("2026-12-27T10:00:00Z");
  const judged: unknown[] = [];
  const sarvam: Sarvam = {
    pick: async () => ({}),
    weigh: async () => ({ options: {}, doubts: {} }),
    async transcribe() {
      if (voiceDown) throw new SarvamError("no_credits", 402);
      const original = hears.shift() ?? "";
      return { original, english: english ?? original };
    },
    async judge(input) {
      judged.push(input);
      if (prismDown) throw new SarvamError("timeout");
      return prism;
    },
    async meanings(asked) {
      judged.push(asked);
      if (prismDown) throw new SarvamError("timeout");
      return { roles: {}, doubts: {} };
    },
    chat: async () => ({}),
    read: async () => "", translate: async () => "", score: async () => ({}),
    speak: async () => new Uint8Array(),
    hear: async () => ({ text: "", code: null }),
    dictate: async () => ({ heard: "", clean: "" }),
  };
  const deps: Deps = { db: memoryStore(), sarvam, now: () => clock };
  return { deps, judged, pass: (ms: number) => { clock += ms; } };
}

const begin = (deps: Deps, extra: Record<string, unknown> = {}) =>
  start(deps, { sitekey: "demo_loan", docId: "udaan-loan-v1", lang: "en", parent: ORIGIN, ...extra });
type Said = string | { continue: true } | { audio: true } | { action: "yes" | "no" };
async function play(deps: Deps, view: View, ...said: Said[]): Promise<View> {
  for (const s of said) {
    const { turn } = view;
    const input: Input = typeof s === "string" ? { turn, text: s } : "audio" in s ? { turn, audio } : { turn, action: "action" in s ? s.action : "continue" };
    view = await answer(deps, view.id, input);
  }
  return view;
}
const next = { continue: true } as const;
const toCheck1: Said[] = ["80,000", next, next, next, next];
const failsWith = (code: string) => expect.objectContaining({ code });

describe("loan demo replays", () => {
  test("only the start confirms the replay, which still needs a pass and gets a receipt and single-use token", async () => {
    const { deps } = setup();
    const open = await begin(deps, { sampleTest: true });
    expect(open).toHaveProperty("sampleTest", true);
    await expect(agree(deps, open.id)).rejects.toEqual(failsWith("not_passed"));
    const check = await play(deps, open, ...toCheck1, "3600 short");
    expect(check).not.toHaveProperty("sampleTest");
    const last = { turn: check.turn, text: "1000", sampleTest: false };
    const done = await answer(deps, open.id, last);
    expect(done.status).toBe("passed");
    expect(done).not.toHaveProperty("sampleTest");
    expect(await readReceipt(deps.db, await receiptIdFor(deps, open.id))).toMatchObject({ status: "passed" });
    const { token } = await agree(deps, open.id);
    const verifyOnce = () => verify(deps.db, "local-demo_loan", token, deps.now());
    expect(await verifyOnce()).toMatchObject({ success: true, checks_passed: 2 });
    expect(await verifyOnce()).toMatchObject({ success: false, error_codes: ["timeout-or-duplicate"] });
    expect(await deps.db.get("results/demo_loan")).toBeNull();
  });

  test("replays needing help stay out of the counts and ordinary answers cannot opt out", async () => {
    const { deps } = setup();
    const lost = await play(deps, await begin(deps, { sampleTest: true }), ...toCheck1, "yes", "yes");
    expect(lost.status).toBe("needs_help");
    expect(await deps.db.get("results/demo_loan")).toBeNull();
    for (const extra of [{}, { sampleTest: false }, { sampleTest: "true" }, { sampleTest: 1 }, { sampleTest: null }]) {
      const open = await begin(deps, extra);
      expect(open).not.toHaveProperty("sampleTest");
      const check = await play(deps, open, ...toCheck1, "3600 short");
      const last = { turn: check.turn, text: "1000", sampleTest: true };
      expect((await answer(deps, open.id, last)).status).toBe("passed");
    }
    expect(await resultsFor(deps.db, "demo_loan", "udaan-loan-v1")).toMatchObject({ finished: 5, guessed: 0, understood: 5 });
  });

  test("the gym ignores the loan replay flag", async () => {
    const { deps } = setup();
    const open = await begin(deps, { sitekey: "demo_gym", docId: "dumroo-gym-v1", parent: "https://dumroo-sample-fitness.netlify.app", sampleTest: true });
    expect(open).not.toHaveProperty("sampleTest");
    expect((await play(deps, open, "18000", next, next, next, next, "6750")).status).toBe("passed");
    expect(await deps.db.get("results/demo_gym")).not.toBeNull();
  });
});

describe("the loan flow", () => {
  test("the agreement follows the current loan question without giving away the guess or the total", async () => {
    const { deps } = setup();
    const start = await begin(deps);
    expect(start).not.toHaveProperty("checkClause");
    const first = await play(deps, start, ...toCheck1);
    expect(first.checkClause).toContain("Rs. 76,400");
    const held = await play(deps, first, "Yes, I understood", "no");
    expect(held).toMatchObject({ checkClause: first.checkClause, quotes: [], verdict: "follow_up" });
    const second = await play(deps, held, "3600");
    expect(second.checkClause).toContain("Rs. 500");
    expect(second.checkClause).not.toContain("1,000");
    expect(await play(deps, second, "1000")).not.toHaveProperty("checkClause");
  });

  test("a person who learns the fee passes both checks", async () => {
    const { deps } = setup();
    let view = await begin(deps);
    expect(view).toMatchObject({ step: { kind: "guess", index: 0, total: 7 }, input: "answer", reveal: null });
    view = await play(deps, view, "80,000");
    expect(view).toMatchObject({ step: { kind: "reveal" }, reveal: { guess: "₹80,000", truth: "₹76,400", right: false }, input: "continue" });
    view = await play(deps, view, next, next, next, next);
    expect(view).toMatchObject({ step: { id: "check1" }, input: "answer" });
    view = await play(deps, view, "No, 3,600 will be short");
    expect(view).toMatchObject({ step: { id: "check2" }, verdict: "correct" });
    view = await play(deps, view, "1000");
    expect(view).toMatchObject({ status: "passed", input: "none", result: { guess: "₹80,000", truth: "₹76,400" } });
    expect(view.result!.headline).toBe("You expected ₹3,600 more than you'll get. Now you know before signing.");
  });

  test("a bare no gets one follow-up, and an acknowledgement never passes", async () => {
    const { deps } = setup();
    let view = await play(deps, await begin(deps), ...toCheck1, "yes, I understood");
    expect(view).toMatchObject({ verdict: "ack_only", step: { id: "check1" } });
    view = await play(deps, view, "no");
    expect(view).toMatchObject({ verdict: "follow_up", prompt: { text: "How much will be short?" } });
    expect(await play(deps, view, "3600")).toMatchObject({ step: { id: "check2" } });
  });

  test("a wrong answer is explained and asked again with other numbers, and a second one ends with a person", async () => {
    const { deps } = setup();
    let view = await play(deps, await begin(deps), ...toCheck1, "yes, it covers it");
    expect(view).toMatchObject({ verdict: "wrong", quotes: [expect.stringContaining("Rs. 3,600")], heard: "yes, it covers it", slips: [{ start: 0, end: 3 }] });
    expect(view.prompt!.text).toContain("₹78,000");
    view = await play(deps, view, "yes");
    expect(view).toMatchObject({ status: "needs_help", input: "none", points: [{ status: "needs_help" }, { status: "open" }] });
    await expect(agree(deps, view.id)).rejects.toEqual(failsWith("not_passed"));
  });

  test("only the words that were wrong are marked, and only in a wrong answer", async () => {
    const { deps } = setup();
    const start = await play(deps, await begin(deps), ...toCheck1);
    expect(start.slips).toEqual([]);
    const right = await play(deps, start, "No, 3,600 will be short");
    expect(right).toMatchObject({ verdict: "correct", slips: [] });
    const wrong = await play(deps, right, "It will be 700 extra");
    expect(wrong).toMatchObject({ verdict: "wrong", heard: "It will be 700 extra" });
    expect(wrong.slips.map(({ start: from, end }) => wrong.heard!.slice(from, end))).toEqual(["700"]);
    // The privacy page says that a check doesn't keep what somebody typed.
    expect(JSON.stringify(await deps.db.get(`sessions/${start.id}`))).not.toContain("700");
  });

  test("six answers that can't be read end with a person, and help is offered after three", async () => {
    const { deps } = setup();
    let view = await play(deps, await begin(deps), ...toCheck1, "blue sky", "blue sky");
    expect(view.offerHelp).toBe(false);
    view = await play(deps, view, "blue sky");
    expect(view.offerHelp).toBe(true);
    expect(await play(deps, view, "blue sky", "blue sky", "blue sky")).toMatchObject({ status: "needs_help" });
  });

  test("a question gets the same question back, costs nothing, and the answer still goes through", async () => {
    const { deps } = setup();
    const open = await play(deps, await begin(deps), ...toCheck1);
    const view = await play(deps, open, ...Array<string>(7).fill("what is the interest rate?"));
    expect(view).toMatchObject({ verdict: "question", heard: "what is the interest rate?", feedback: [], prompt: open.prompt, step: { id: "check1" }, offerHelp: false, points: [{ tries: 0, status: "open" }, {}] });
    expect(await play(deps, view, "3600 short", "1000")).toMatchObject({ status: "passed" });
  });

  test("a question is not taken as the guess", async () => {
    const { deps } = setup();
    const open = await begin(deps);
    const view = await play(deps, open, "Can I cancel early?");
    expect(view).toMatchObject({ verdict: "question", step: { kind: "guess" }, prompt: open.prompt });
    expect(await play(deps, view, "is it 80,000?")).toMatchObject({ step: { kind: "reveal" }, reveal: { guess: "₹80,000" } });
  });

  test("asking to hear it again repeats the question and looks nothing up", async () => {
    const { deps } = setup();
    const open = await begin(deps);
    const again = await play(deps, open, "say that again");
    expect(again).toMatchObject({ verdict: null, step: { kind: "guess" }, prompt: open.prompt });
    const check = await play(deps, again, ...toCheck1);
    expect(await play(deps, check, "say that again")).toMatchObject({ verdict: null, prompt: check.prompt, step: { id: "check1" } });
  });

  test("the same flow works in Hindi", async () => {
    const { deps } = setup();
    const view = await play(deps, await begin(deps, { lang: "hi" }), "अस्सी हज़ार", next, next, next, next, "नहीं, 3600 रुपये कम पड़ेंगे", "हज़ार रुपये");
    expect(view).toMatchObject({ status: "passed", result: { guess: "₹80,000" } });
  });

  test("both flows work in Marathi, and a question is asked again", async () => {
    const { deps } = setup();
    const view = await play(deps, await begin(deps, { lang: "mr" }), "ऐंशी हजार", next, next, next, next, "व्याज किती आहे?");
    expect(view).toMatchObject({ verdict: "question", step: { id: "check1" } });
    expect(await play(deps, view, "3,600 रुपये", "हजार रुपये")).toMatchObject({ status: "passed", result: { guess: "₹80,000" } });
    const { deps: gym } = setup({ prism: { yes: 0.95, reason_match: 0.95 } });
    const joining = await start(gym, { sitekey: "demo_gym", docId: "dumroo-gym-v1", lang: "mr", parent: "https://dumroo-sample-fitness.netlify.app" });
    expect(await play(gym, joining, "अठरा हजार", next, next, next, next, "हो", "उरलेल्या महिन्यांची अर्धी फी")).toMatchObject({ status: "passed" });
  });

  test("the gym flow works, and its first follow-up takes the reason", async () => {
    const { deps } = setup({ prism: { yes: 0.95, reason_match: 0.95 } });
    let view = await start(deps, { sitekey: "demo_gym", docId: "dumroo-gym-v1", lang: "en", parent: "https://dumroo-sample-fitness.netlify.app" });
    view = await play(deps, view, "18000", next, next, next, next, "yes");
    expect(view).toMatchObject({ verdict: "follow_up" });
    expect(await play(deps, view, "half of the remaining months")).toMatchObject({ status: "passed" });
  });
});

describe("voice", () => {
  function wav(samples: Int16Array<ArrayBuffer>, channels = 1) {
    const block = 2 * channels;
    return new Blob([
      "RIFF", new Uint32Array([46 + samples.byteLength]), "WAVEfmt ", new Uint32Array([16]),
      new Uint16Array([1, channels]), new Uint32Array([16_000, 16_000 * block]), new Uint16Array([block, 16]),
      "JUNK", new Uint32Array([1]), new Uint8Array(2), "data", new Uint32Array([samples.byteLength]), samples,
    ], { type: "audio/wav" });
  }

  test("silence and steady noise leave the Hindi fee question, attempts and call budget untouched", async () => {
    const { deps } = setup({ hears: ["हाँ"] });
    const view = await play(deps, await begin(deps, { lang: "hi" }), ...toCheck1);
    const transcribe = vi.spyOn(deps.sarvam, "transcribe");
    const write = vi.spyOn(deps.db, "put");
    let seed = 42;
    const noise = Int16Array.from({ length: 48_000 }, () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return (seed / 2 ** 32 - 0.5) * 1700;
    });
    for (const samples of [new Int16Array(48_000), noise]) {
      await expect(answer(deps, view.id, { turn: view.turn, audio: wav(samples) })).rejects.toMatchObject({ code: "not_heard", status: 422 });
    }
    expect(transcribe).not.toHaveBeenCalled();
    expect(write).not.toHaveBeenCalled();
    await expect(agree(deps, view.id)).rejects.toEqual(failsWith("not_passed"));
    const retry = await play(deps, view, { audio: true });
    expect(retry).toMatchObject({ verdict: "wrong", points: [{ tries: 1 }, {}] });
    await expect(answer(deps, retry.id, { turn: retry.turn, audio: wav(noise) })).rejects.toEqual(failsWith("not_heard"));
    expect(await play(deps, retry, "1600 कम पड़ेंगे")).toMatchObject({ step: { id: "check2" }, verdict: "correct" });
  });

  test("a quiet answer on just one channel, a truncated WAV and unknown formats still go to transcription", async () => {
    const { deps } = setup({ hears: ["80000", "80000", "80000"] });
    const quiet = wav(Int16Array.from({ length: 32_000 }, (_, i) => i % 2 && i > 14_000 && i < 20_000 ? 6 * Math.sin(i / 20) : 0), 2);
    const silent = wav(new Int16Array(16_000));
    for (const audio of [quiet, silent.slice(0, -2, silent.type), new Blob([silent], { type: "audio/webm" })]) {
      const { id, turn } = await begin(deps);
      expect(await answer(deps, id, { turn, audio })).toMatchObject({ step: { kind: "reveal" }, reveal: { guess: "₹80,000" } });
    }
  });

  test("a spoken amount that looks wrong is read back before it counts", async () => {
    const { deps } = setup({ hears: ["5,000", "5,000", "1,000"] });
    let view = await play(deps, await begin(deps), ...toCheck1, "3600 short", { audio: true });
    expect(view).toMatchObject({ input: "confirm", prompt: { text: "I heard ₹5,000. Is that what you said?" }, verdict: null, heard: "5,000", slips: [{ start: 0, end: 5 }] });
    view = await play(deps, view, { action: "no" });
    expect(view).toMatchObject({ input: "answer", points: [{}, { tries: 0 }] });
    view = await play(deps, view, { audio: true }, { action: "yes" });
    expect(view).toMatchObject({ verdict: "wrong", points: [{}, { tries: 1 }] });
  });

  test("saying a new amount instead of yes or no is graded", async () => {
    const { deps } = setup({ hears: ["5,000", "1,000"] });
    expect(await play(deps, await begin(deps), ...toCheck1, "3600 short", { audio: true }, { audio: true })).toMatchObject({ status: "passed" });
  });

  test("when Sarvam fails the turn is untouched and typing still works", async () => {
    const { deps } = setup({ voiceDown: true });
    const view = await play(deps, await begin(deps), ...toCheck1);
    await expect(play(deps, view, { audio: true })).rejects.toEqual(failsWith("voice_unavailable"));
    expect(await play(deps, view, "3600 short", "1000")).toMatchObject({ status: "passed" });
  });

  test.each([
    ["500 के हिसाब से ₹1000।", "₹1000 at the rate of ₹500.", "correct"],
    ["1000", "500", "unclear"],
    ["₹1000 और लगेंगे।", "Another 10,000 will be required.", "unclear"],
  ])("Hindi speech %s heard as %s in English: %s", async (original, english, verdict) => {
    const { deps } = setup({ hears: [original], english });
    expect(await play(deps, await begin(deps, { lang: "hi" }), ...toCheck1, "3600 कम पड़ेंगे", { audio: true })).toMatchObject({ verdict });
  });

  test("silence is asked again and is not a wrong answer", async () => {
    const { deps } = setup({ hears: ["", ""] });
    let view = await play(deps, await begin(deps), { audio: true });
    expect(view).toMatchObject({ step: { kind: "guess" }, verdict: "unclear" });
    view = await play(deps, view, ...toCheck1, { audio: true });
    expect(view).toMatchObject({ verdict: "unclear", points: [{ tries: 0 }, {}] });
  });

  test("when Prism is down the question asks for an amount", async () => {
    const { deps } = setup({ prismDown: true });
    const view = await play(deps, await begin(deps), ...toCheck1, "because of the fee somehow");
    expect(view.shortfall).toMatchObject({ needed: "₹80,000", arrives: "₹76,400" });
    expect(view.prompt!.text).toContain("How much will be short?");
    expect(await play(deps, view, "3600", "1000")).toMatchObject({ status: "passed" });
  });

  test("past the day's cap voice pauses, Prism is not called and typing continues", async () => {
    process.env.YAANI_DAILY_CALLS = "0";
    try {
      const { deps, judged } = setup();
      const view = await play(deps, await begin(deps), ...toCheck1);
      await expect(play(deps, view, { audio: true })).rejects.toEqual(failsWith("voice_paused"));
      expect(await play(deps, view, "3600 short", "1000")).toMatchObject({ status: "passed" });
      expect(judged).toEqual([]);
    } finally {
      delete process.env.YAANI_DAILY_CALLS;
    }
  });
});

describe("safety", () => {
  test("no answer is sent before its step", async () => {
    const { deps } = setup();
    let view = await begin(deps);
    const seen: string[] = [JSON.stringify(view)];
    expect(seen[0]).not.toMatch(/76,?400|3,?600/);
    view = await play(deps, view, ...toCheck1);
    // The first answer, 3,600, is the fee and is said aloud. The answers to check 2 and to every retry are not.
    expect(JSON.stringify(view)).not.toMatch(/1,?600\b|1,?000\b|1,?500\b/);
    for (const key of ["loan.check1_answer", "loan.check2_reexplain", "loan.check1_retry"]) expect(await clipAllowed(deps, view.id, key)).toBeNull();
    expect(await clipAllowed(deps, view.id, "loan.reveal_wrong")).toEqual({ lang: "en", speak: null });
  });

  test("twenty answers at once count once", async () => {
    const { deps } = setup();
    const view = await play(deps, await begin(deps), ...toCheck1);
    const results = await Promise.allSettled(Array.from({ length: 20 }, () => play(deps, view, "yes")));
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    const lost = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect((lost.reason as ServiceError).view).toMatchObject({ status: "active", points: [{ tries: 1 }, {}] });
  });

  test("an old turn and a skipped step are refused", async () => {
    const { deps } = setup();
    const view = await begin(deps);
    await play(deps, view, "80000");
    await expect(play(deps, view, "76400")).rejects.toEqual(failsWith("old_turn"));
    await expect(play(deps, await begin(deps), next)).rejects.toEqual(failsWith("bad_request"));
  });

  test("another website, another site's document and made-up IDs are refused", async () => {
    const { deps } = setup();
    await expect(begin(deps, { parent: "https://evil.example" })).rejects.toEqual(failsWith("not_allowed"));
    await expect(begin(deps, { parent: undefined })).rejects.toEqual(failsWith("not_allowed"));
    await expect(begin(deps, { docId: "dumroo-gym-v1" })).rejects.toEqual(failsWith("bad_request"));
    await expect(begin(deps, { sitekey: "constructor" })).rejects.toEqual(failsWith("bad_request"));
    await expect(answer(deps, "../tokens/x", { turn: 0, text: "1" })).rejects.toEqual(failsWith("not_found"));
  });

  test("nothing a person said is stored", async () => {
    const base = memoryStore();
    const written: string[] = [];
    const { deps } = setup({ hears: ["my name is Ravi, 80,000"] });
    const spied: Deps = { ...deps, db: { ...base, put: (key, value, version) => (written.push(JSON.stringify(value)), base.put(key, value, version)) } };
    await play(spied, await begin(spied), { audio: true }, next, next, next, next, "Ravi says 3600 short", "blue Ravi");
    expect(written.join()).not.toContain("Ravi");
  });
});

describe("tokens", () => {
  const secret = "local-demo_loan";
  async function passed() {
    const s = setup();
    const view = await play(s.deps, await begin(s.deps), ...toCheck1, "3600 short", "1000");
    return { ...s, view, check: (response: unknown, as = secret) => verify(s.deps.db, as, response, s.deps.now()) };
  }

  test("a passed session makes a token that works once and carries the document's hash", async () => {
    const { deps, view, check } = await passed();
    const { token } = await agree(deps, view.id);
    expect(await check(token, "wrong")).toMatchObject({ success: false, error_codes: ["invalid-input-secret"] });
    expect(await check(token, "local-demo_gym")).toMatchObject({ success: false, error_codes: ["invalid-input-response"] });
    expect(await check(token)).toMatchObject({ success: true, outcome: "understood", doc_id: "udaan-loan-v1", doc_hash: termsHash(publicDocs["udaan-loan-v1"].terms), checks_passed: 2 });
    expect(await check(token)).toMatchObject({ success: false, error_codes: ["timeout-or-duplicate"] });
  });

  test("of twenty checks at once one succeeds", async () => {
    const { deps, view, check } = await passed();
    const { token } = await agree(deps, view.id);
    const results = await Promise.all(Array.from({ length: 20 }, () => check(token)));
    expect(results.filter(({ success }) => success)).toHaveLength(1);
  });

  test("tokens expire, a new one replaces the old, and a pass lasts 30 minutes", async () => {
    const { deps, view, check, pass } = await passed();
    const first = await agree(deps, view.id);
    const second = await agree(deps, view.id);
    expect((await check(first.token)).success).toBe(false);
    pass(5 * 60_000 + 1);
    expect(await check(second.token)).toMatchObject({ error_codes: ["timeout-or-duplicate"] });
    expect((await check((await agree(deps, view.id)).token)).success).toBe(true);
    pass(30 * 60_000);
    await expect(agree(deps, view.id)).rejects.toEqual(failsWith("not_passed"));
  });

  test.each([undefined, "", "fake", "x".repeat(5000), 5])("a bad token is refused: %#", async (token) => {
    const { check } = await passed();
    expect((await check(token)).success).toBe(false);
  });

  test("a receipt holds the result and is only for a finished session", async () => {
    const { deps, view } = await passed();
    expect(await readReceipt(deps.db, await receiptIdFor(deps, view.id))).toMatchObject({ status: "passed", guess: 80000 });
    const open = await begin(deps);
    await expect(receiptIdFor(deps, open.id)).rejects.toEqual(failsWith("not_passed"));
  });
});

test("every line a step can show has a recording's text in each language", () => {
  for (const { scripts } of Object.values(serverFixtures)) for (const { text } of Object.values(scripts)) expect(Object.values(text).every(Boolean)).toBe(true);
});

describe("the pen", () => {
  test("every line has a voice timing, and every pointer falls inside its recording", () => {
    for (const doc of Object.keys(serverFixtures).filter(isSample).map(sampleDoc)) {
      const { scripts, pointers } = doc.fixture;
      for (const lang of LANGS) {
        for (const key of [...Object.keys(scripts), ...Object.keys(commonScripts)]) {
          const { mouth, points } = lineFor(doc, key, lang);
          expect(mouth, `${lang}/${key}`).toMatch(/^[a-j]{6,}$/);
          expect(points.length).toBe((pointers as Record<string, readonly unknown[]>)[key]?.length ?? 0);
          for (const { at } of points) expect(at, `${lang}/${key}`).toBeLessThan(mouth.length / MOUTH_FPS);
          expect(points.every(({ at }) => at >= 0)).toBe(true);
        }
      }
    }
  });

  test("a wrong answer sends it back to the line, and a right one is remembered", async () => {
    const { deps } = setup();
    let view = await play(deps, await begin(deps), ...toCheck1, "yes, 80,000");
    expect(view.verdict).toBe("wrong");
    expect(view.feedback[0]!.text).toContain("Look at this line carefully");
    expect(view.feedback[1]!.points.map(({ words }) => words)).toContain("Rs. 3,600");
    expect(view.understood).toEqual([]);
    view = await play(deps, view, "1,600");
    expect(view.understood).toEqual([expect.stringContaining("processing fee of Rs. 3,600")]);
  });
});

test.each([
  [false, "The processing fee takes 3600 off the top, so 76000 lands in my account."],
  [false, "76000 lands in my account. I'm 3600 short."],
  [false, "76400 lands in my account, 3600 short, 3650 short."],
  [true, "76000 lands in my account, 1600 short."],
  [true, "I am 1600 short. 76000 lands in my account."],
])("one true figure cannot mask a conflicting deposit or gap (retry %s) %s", async (retry, text) => {
  const { deps } = setup({ prism: { no: 1, reason_match: 1 } });
  const open = await play(deps, await begin(deps), ...toCheck1);
  const check = retry ? await play(deps, open, "80000") : open;
  const held = await play(deps, check, text);
  expect(held.step.id).toBe("check1");
  await expect(agree(deps, held.id)).rejects.toEqual(failsWith("not_passed"));
  const exact = await play(deps, held, retry ? "1600" : "3600");
  expect(exact.step.id).toBe("check2");
});

test.each([
  ["hi", "3600 का चार्ज पहले लगेगा। 76000 बचेंगे।"],
  ["mr", "८०००० मधून ३६५० फी कापून उरलेले ७६४०० पाठवतील."],
])("a spoken explanation in %s must get the deduction and the deposit right", async (lang, text) => {
  const { deps } = setup({ hears: [text], prism: { no: 1, reason_match: 1 } });
  const held = await play(deps, await begin(deps, { lang }), ...toCheck1, { audio: true });
  expect(held.step.id).toBe("check1");
  await expect(agree(deps, held.id)).rejects.toEqual(failsWith("not_passed"));
});

test("a rounded deposit must be backed up by the actual shortfall before the loan advances", async () => {
  for (const spoken of [true, false]) {
    const rounded = "No, after the fee I'll get only ₹76,000.";
    const { deps } = setup({ hears: [rounded] });
    const open = await play(deps, await begin(deps), ...toCheck1);
    const asked = await play(deps, open, spoken ? { audio: true } : rounded);
    expect(asked.shortfall).toMatchObject({ needed: "₹80,000", arrives: "₹76,400" });
    expect(asked).toMatchObject({ step: { id: "check1" }, verdict: "follow_up", prompt: { text: "How much will be short?" } });
    await expect(agree(deps, asked.id)).rejects.toEqual(failsWith("not_passed"));
    const stillOpen = await play(deps, asked, "3550");
    expect(stillOpen.step.id).toBe("check1");
    expect(await play(deps, stillOpen, "3600")).toMatchObject({ step: { id: "check2" }, verdict: "correct" });
  }
});

test.each(LANGS)("an unclear course amount gets a precise shortfall question in %s", async (lang) => {
  for (const spoken of [false, true]) {
    const uncertain = { en: "Maybe 76400", hi: "शायद ७६४००", mr: "बहुतेक ७६४००" }[lang];
    const { deps } = setup({ hears: [uncertain], prism: { no: 1, reason_match: 1 } });
    const view = await play(deps, await begin(deps, { lang }), ...toCheck1, spoken ? { audio: true } : uncertain);
    expect(view).toMatchObject({
      verdict: "unclear", feedback: [{ clip: "just_amount" }], prompt: { clip: "loan.check1_outage" },
      points: [{ tries: 0 }, {}],
    });
    await expect(agree(deps, view.id)).rejects.toEqual(failsWith("not_passed"));
    const net = await play(deps, view, "76400");
    expect(net).toMatchObject({ step: { id: "check1" }, verdict: "unclear" });
    const correct = await play(deps, net, "3600");
    expect(correct).toMatchObject({ step: { id: "check2" }, verdict: "correct" });
    await expect(agree(deps, correct.id)).rejects.toEqual(failsWith("not_passed"));
  }
});

test("the shortfall prompt names the new course price after a wrong answer", async () => {
  const { deps } = setup();
  const held = await play(deps, await begin(deps), ...toCheck1, "Yes", "Maybe 1600");
  expect(held).toMatchObject({
    verdict: "unclear", feedback: [{ clip: "just_amount" }], prompt: { clip: "loan.check1_retry_outage" },
    points: [{ tries: 1 }, {}],
  });
  expect(held.shortfall).toMatchObject({ needed: "₹78,000", arrives: "₹76,400" });
  expect(held.prompt?.text).toContain("78,000");
  expect(held.prompt?.text).not.toContain("1,600");
  expect(await play(deps, held, "1600")).toMatchObject({ step: { id: "check2" }, verdict: "correct" });
});

test.each(["maybe shayad 4–5 hazaar", "maybe shayad chaar se paanch hazaar", "four to five thousand", "3,600-4,000", "₹3,600 to ₹4,000", "3 se 4 hazar", "३ से ४ हज़ार"])("a range gets a gentle clarification without a miss or pass (%#)", async (range) => {
  for (const spoken of [false, true]) {
    const { deps } = setup({ hears: [range], prism: { no: 1, reason_match: 1 } });
    const check = await play(deps, await begin(deps), ...toCheck1);
    const held = await play(deps, check, spoken ? { audio: true } : range);
    expect(held).toMatchObject({ verdict: "unclear", input: "answer", points: [{ tries: 0 }, {}] });
    expect(held).toMatchObject({
      shortfall: { needed: "₹80,000", arrives: "₹76,400" },
      estimateHint: expect.stringContaining("estimate"),
    });
    await expect(agree(deps, held.id)).rejects.toEqual(failsWith("not_passed"));
    const next = await play(deps, held, "3600");
    expect(next.step.id).toBe("check2");
    expect(next).not.toHaveProperty("shortfall");
    expect(next).not.toHaveProperty("estimateHint");
    const late = await play(deps, next, "500–1000");
    expect(late).toMatchObject({ verdict: "unclear", estimateHint: expect.any(String) });
    expect(late).not.toHaveProperty("shortfall");
    expect(await play(deps, late, "1000")).toMatchObject({ status: "passed" });
  }
});

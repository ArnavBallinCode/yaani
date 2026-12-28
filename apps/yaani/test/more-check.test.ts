import { describe, expect, test, vi } from "vitest";
import { MORE_CHECK_LANGS, type CheckLang } from "@yaani/core";
import { loanFixture, loanIn, type PrismResult } from "@yaani/core/server";
import { askInSession } from "@/lib/ask";
import { langsOf } from "@/lib/lines";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import { agree, answer, clipAllowed, readReceipt, receiptIdFor, start, type Deps, type Input } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { termsHash, verify } from "@/lib/tokens";
import type { View } from "@/lib/view";

const audio = new Blob(["sound"], { type: "audio/webm" });
const next = { continue: true } as const;
type Said = string | { continue: true } | { audio: true } | { action: "yes" | "no" };

/** What each answer is in English, as the model would put it. */
const ENGLISH: Readonly<Record<string, string>> = {
  "না, ফি দিতে 3,600 টাকা কম পড়বে": "No, it will be short by 3,600 rupees.",
  "না, ফি দিতে 4,600 টাকা কম পড়বে": "No, it will be short by 4,600 rupees.",
  "3,600 টাকা কম পড়বে না": "It will be short by 3,600 rupees.",
  "না, পুরো ফি দেওয়া যাবে না": "No, the full fee cannot be paid.",
  "হ্যাঁ, বুঝেছি": "Yes, I understood.",
  "জানি না": "I don't know.",
  "আবার বলুন": "Please say that again.",
  "প্রসেসিং ফি কী?": "What is a processing fee?",
  "আমার মনে হয় 80,000 এর মধ্যে 70,000 আসবে": "I think 70,000 out of 80,000 will come",
  "1,000 টাকা বাড়তি লাগবে": "1,000 rupees extra must be paid.",
};

interface Setup { hears?: string[]; english?: string; prism?: PrismResult; faithful?: number; modelDown?: boolean; judgeDown?: boolean }

function setup({ hears = [], english, prism = {}, faithful = 0.95, modelDown, judgeDown }: Setup = {}) {
  let clock = Date.parse("2026-12-27T10:00:00Z");
  const down = () => { throw new SarvamError("timeout"); };
  const sarvam = {
    transcribe: vi.fn(async (_audio: Blob, _lang: CheckLang) => {
      const original = hears.shift() ?? "";
      return { original, english: english ?? ENGLISH[original] ?? original };
    }),
    judge: vi.fn(async () => (judgeDown ? down() : prism)),
    chat: vi.fn(async (_system: string, user: string) => (modelDown ? down() : { english: ENGLISH[(JSON.parse(user) as { said: string }).said] ?? "" })),
    score: vi.fn(async () => ({ faithful })),
    speak: vi.fn(async () => new Uint8Array([1, 2, 3])),
    translate: vi.fn(async () => ""), pick: async () => ({}), read: async () => "",
    hear: async () => ({ text: "", code: null }), dictate: async () => ({ heard: "", clean: "" }),
  };
  const deps: Deps = { db: memoryStore(), sarvam: sarvam as unknown as Sarvam, now: () => clock };
  return { deps, sarvam, pass: (ms: number) => { clock += ms; } };
}

const begin = (deps: Deps, lang: CheckLang = "bn", extra: Record<string, unknown> = {}) =>
  start(deps, { sitekey: "demo_loan", docId: "udaan-loan-v1", lang, parent: "https://udaan-sample-finance.netlify.app", ...extra });
async function play(deps: Deps, view: View, ...said: Said[]): Promise<View> {
  for (const s of said) {
    const { turn } = view;
    const input: Input = typeof s === "string" ? { turn, text: s } : "audio" in s ? { turn, audio } : { turn, action: "action" in s ? s.action : "continue" };
    view = await answer(deps, view.id, input);
  }
  return view;
}
const toCheck1: Said[] = ["80,000", next, next, next, next];
const failsWith = (code: string) => expect.objectContaining({ code });

describe("a check in a newer language", () => {
  test("only the sample loan has one", async () => {
    expect(langsOf("udaan-loan-v1")).toEqual(["en", "hi", "mr", ...MORE_CHECK_LANGS]);
    expect(langsOf("dumroo-gym-v1")).toEqual(["en", "hi", "mr"]);
    const { deps } = setup();
    for (const lang of ["as", "ur", "mai", "fr", "toString"]) await expect(begin(deps, lang as CheckLang)).rejects.toEqual(failsWith("bad_request"));
    await expect(begin(deps, "bn", { sitekey: "demo_gym", docId: "dumroo-gym-v1", parent: "https://dumroo-sample-fitness.netlify.app" })).rejects.toEqual(failsWith("bad_request"));
  });

  test.each(MORE_CHECK_LANGS)("%s: every word is in that language, and numbers alone can pass it without any model", async (lang) => {
    const { deps, sarvam } = setup();
    const lines = loanIn(lang);
    const open = await begin(deps, lang);
    expect(open).toMatchObject({ lang, prompt: { text: lines.script("loan.guess"), clip: "loan.guess" }, step: { label: lines.step("guess") } });

    const reveal = await play(deps, open, "80,000");
    expect(reveal).toMatchObject({ prompt: { text: lines.script("loan.reveal_wrong") }, reveal: { guess: "₹80,000", truth: "₹76,400" } });
    expect(reveal.prompt!.points.map(({ note }) => note)).toEqual([lines.pen("The loan"), lines.pen("Cut first"), "80,000 − 3,600 = 76,400"]);

    const passed = await play(deps, reveal, next, next, next, next, "3,600", "1,000");
    expect(passed).toMatchObject({ status: "passed", feedback: [{ text: lines.script("correct") }], result: { headline: lines.headline(80_000) } });
    expect(passed.result!.facts.map(({ label }) => label)).toEqual(["received", "fee", "instalment", "totalRepaid", "totalCost", "lateCharge"].map(lines.fact));
    expect(sarvam.chat).not.toHaveBeenCalled();

    const { token } = await agree(deps, open.id);
    const language = lang === "od" ? "or-IN" : `${lang}-IN`;
    expect(await verify(deps.db, "local-demo_loan", token, deps.now())).toMatchObject({ success: true, doc_hash: termsHash(loanFixture.terms), language });
    expect(await readReceipt(deps.db, await receiptIdFor(deps, open.id))).toMatchObject({ lang, status: "passed" });
  });

  test("a right answer in a sentence passes, and is shown in the person's own words", async () => {
    const { deps, sarvam } = setup();
    const view = await play(deps, await begin(deps), ...toCheck1, "না, ফি দিতে ৩,৬০০ টাকা কম পড়বে");
    expect(view).toMatchObject({ verdict: "correct", heard: "না, ফি দিতে ৩,৬০০ টাকা কম পড়বে", step: { id: "check2" } });
    expect(sarvam.chat).toHaveBeenCalledTimes(1);
  });

  test("a wrong one gets the explanation in the same language", async () => {
    const { deps } = setup();
    const lines = loanIn("bn");
    const view = await play(deps, await begin(deps), ...toCheck1, "না, ফি দিতে 4,600 টাকা কম পড়বে");
    expect(view.verdict).toBe("wrong");
    expect(view.feedback.map(({ text }) => text)).toEqual([lines.script("look"), lines.script("loan.check1_reexplain")]);
    expect(view.prompt!.text).toBe(lines.script("loan.check1_retry"));
  });

  test("half an answer gets the follow-up", async () => {
    const { deps } = setup();
    const view = await play(deps, await begin(deps), ...toCheck1, "না, পুরো ফি দেওয়া যাবে না");
    expect(view).toMatchObject({ verdict: "follow_up", prompt: { text: loanIn("bn").script("loan.check1_followup") } });
    expect(await play(deps, view, "3600")).toMatchObject({ verdict: "correct" });
  });

  test("'yes, I understood' is never a pass", async () => {
    const { deps } = setup();
    expect(await play(deps, await begin(deps), ...toCheck1, "হ্যাঁ, বুঝেছি")).toMatchObject({ verdict: "ack_only", step: { id: "check1" } });
  });

  test("not knowing, a repeat and a question are understood", async () => {
    const { deps } = setup();
    const check = await play(deps, await begin(deps), ...toCheck1);
    expect(await play(deps, check, "আবার বলুন")).toMatchObject({ verdict: null, prompt: check.prompt });
    const asked = await play(deps, await play(deps, await begin(deps), ...toCheck1), "প্রসেসিং ফি কী?");
    expect(asked).toMatchObject({ verdict: "question", heard: "প্রসেসিং ফি কী?" });
    expect(await play(deps, asked, "জানি না")).toMatchObject({ verdict: "dont_know" });
  });
});

describe("when a reading can't be trusted", () => {
  // The model lost the "not". Without the check this would be a pass.
  test("a wrong answer never passes: the person is asked for just the amount", async () => {
    const { deps } = setup();
    const lines = loanIn("bn");
    const view = await play(deps, await begin(deps), ...toCheck1, "3,600 টাকা কম পড়বে না");
    expect(view).toMatchObject({ verdict: "unclear", step: { id: "check1" }, feedback: [{ clip: "just_amount", text: lines.script("just_amount") }], prompt: { text: lines.script("loan.check1_outage") } });
    // Code reads the amount by itself, so nobody is stuck.
    expect(await play(deps, view, "৩৬০০ টাকা")).toMatchObject({ verdict: "correct" });
  });

  test("nor does one that Prism doubts, or one typed in English letters", async () => {
    const doubted = setup({ faithful: 0.4 });
    expect(await play(doubted.deps, await begin(doubted.deps), ...toCheck1, "না, ফি দিতে 3,600 টাকা কম পড়বে")).toMatchObject({ verdict: "unclear" });
    const { deps, sarvam } = setup();
    expect(await play(deps, await begin(deps, "ta"), ...toCheck1, "3600 rupees kuraiyadhu")).toMatchObject({ verdict: "unclear", step: { id: "check1" } });
    expect(sarvam.chat).not.toHaveBeenCalled();
  });

  test("it is not counted as a wrong answer, and help is offered after three", async () => {
    const { deps } = setup({ faithful: 0 });
    const said = "না, ফি দিতে 4,600 টাকা কম পড়বে";
    const view = await play(deps, await begin(deps), ...toCheck1, said, said, said);
    expect(view).toMatchObject({ verdict: "unclear", offerHelp: true, points: [{ tries: 0 }, { tries: 0 }] });
  });

  test("when Sarvam is down, questions ask for an amount and numbers still pass", async () => {
    const { deps, sarvam } = setup({ modelDown: true, judgeDown: true });
    const view = await play(deps, await begin(deps), ...toCheck1, "না, ফি দিতে 3,600 টাকা কম পড়বে");
    expect(view).toMatchObject({ verdict: "unclear", prompt: { text: loanIn("bn").script("loan.check1_outage") } });
    expect(await play(deps, view, "3600", "1000")).toMatchObject({ status: "passed" });
    expect(sarvam.chat).toHaveBeenCalledTimes(1);
  });

  test("a guess in a sentence still counts, and a guess without a number moves on", async () => {
    const { deps } = setup({ modelDown: true });
    expect(await play(deps, await begin(deps), "আমার মনে হয় 80,000 এর মধ্যে 70,000 আসবে")).toMatchObject({ reveal: { guess: "₹70,000" } });
    expect(await play(deps, await begin(deps), "আমি বলতে পারব না")).toMatchObject({ step: { id: "reveal" }, reveal: { guess: null } });
  });
});

describe("the plainest answers", () => {
  const PLAIN_ANSWERS = [
    ["bn", "৩,৬০০ টাকা কম পড়বে", "১,০০০ টাকা বাড়তি লাগবে"], ["gu", "3,600 રૂપિયા ઓછા પડશે", "1,000 રૂપિયા વધારે લાગશે"], ["kn", "3,600 ರೂಪಾಯಿ ಕಡಿಮೆ ಬೀಳುತ್ತೆ", "1,000 ರೂಪಾಯಿ ಹೆಚ್ಚುವರಿ ಕಟ್ಟಬೇಕು"],
    ["ml", "3,600 രൂപ കുറവ് വരും", "1,000 രൂപ അധികം കൊടുക്കണം"], ["od", "3,600 ଟଙ୍କା କମ୍ ପଡ଼ିବ", "1,000 ଟଙ୍କା ଅଧିକ ଲାଗିବ"], ["pa", "3,600 ਰੁਪਏ ਘੱਟ ਪੈਣਗੇ", "1,000 ਰੁਪਏ ਹੋਰ ਲੱਗਣਗੇ"],
    ["ta", "76,400 ரூபாய் தான் வரும்", "1,000 ரூபாய் கூடுதலா கட்டணும்"], ["te", "3,600 రూపాయలు తక్కువ పడతాయి", "1,000 రూపాయలు అదనంగా కట్టాలి"],
  ] as const;

  test.each(PLAIN_ANSWERS)("%s: %s, then %s. Both pass even when Sarvam is down", async (lang, first, second) => {
    const { deps, sarvam } = setup({ modelDown: true, judgeDown: true });
    const view = await play(deps, await begin(deps, lang), ...toCheck1, first);
    expect(view).toMatchObject({ verdict: "correct", heard: first, step: { id: "check2" } });
    expect(await play(deps, view, second)).toMatchObject({ verdict: "correct", status: "passed" });
    expect(sarvam.chat).not.toHaveBeenCalled();
  });

  test.each(PLAIN_ANSWERS)("%s: the same words with a wrong amount are wrong", async (lang, first, second) => {
    const { deps } = setup({ modelDown: true, judgeDown: true });
    const wrong = await play(deps, await begin(deps, lang), ...toCheck1, first.replace(/৩,৬০০|3,600/, "4,600").replace("76,400", "80,000"));
    expect(wrong).toMatchObject({ verdict: "wrong", step: { id: "check1" } });
    const right = await play(deps, await begin(deps, lang), ...toCheck1, first);
    expect(await play(deps, right, second.replace(/১,০০০|1,000/, "500"))).toMatchObject({ verdict: "wrong", step: { id: "check2" } });
  });
});

describe("a spoken answer in a newer language", () => {
  test("is heard in that language, and passes when both hearings agree", async () => {
    const { deps, sarvam } = setup({ hears: ["না, ফি দিতে 3,600 টাকা কম পড়বে"] });
    expect(await play(deps, await begin(deps), ...toCheck1, { audio: true })).toMatchObject({ verdict: "correct", heard: "না, ফি দিতে 3,600 টাকা কম পড়বে" });
    expect(sarvam.transcribe).toHaveBeenCalledWith(audio, "bn");
  });

  test.each(["No, it will be short by 6,300 rupees.", "Yes, the money will be enough."])("never passes when the second hearing says: %s", async (english) => {
    const { deps } = setup({ hears: ["না, ফি দিতে 3,600 টাকা কম পড়বে"], english });
    expect(await play(deps, await begin(deps), ...toCheck1, { audio: true })).toMatchObject({ verdict: "unclear" });
  });

  test("a wrong amount is read back first, in the same language", async () => {
    const { deps } = setup({ hears: ["না, ফি দিতে 4,600 টাকা কম পড়বে"] });
    const lines = loanIn("bn");
    const asked = await play(deps, await begin(deps), ...toCheck1, { audio: true });
    expect(asked).toMatchObject({ input: "confirm", prompt: { text: lines.readBack(4_600), clip: null } });
    expect(asked.slips.map(({ start, end }) => asked.heard!.slice(start, end))).toEqual(["4,600"]);
    expect(await play(deps, asked, { action: "no" })).toMatchObject({ verdict: "unclear", points: [{ tries: 0 }, { tries: 0 }] });
  });
});

describe("recordings", () => {
  test("a line that was never recorded is spoken once and kept", async () => {
    const { deps, sarvam } = setup();
    const view = await begin(deps);
    const clip = (await clipAllowed(deps, view.id, "loan.guess"))!;
    expect(clip.lang).toBe("bn");
    if (clip.speak) {
      await clip.speak();
      await (await clipAllowed(deps, view.id, "loan.guess"))!.speak!();
      expect(sarvam.speak).toHaveBeenCalledTimes(1);
      expect(sarvam.speak).toHaveBeenCalledWith(loanIn("bn").script("loan.guess"), "bn");
    }
    // English was recorded long ago, so it is never spoken again.
    const english = await begin(deps, "en");
    expect((await clipAllowed(deps, english.id, "loan.guess"))!.speak).toBeNull();
  });
});

describe("a question of their own", () => {
  const QUOTE = "Rs. 500 is payable for every instalment not received by its due date.";
  function asking({ meaning = 0.95 } = {}) {
    const made = setup();
    made.sarvam.chat.mockImplementation(async (_system: string, user: string) => {
      const { question } = JSON.parse(user) as { question?: string };
      return (question ? { asked: "What if I pay one instalment late?", quotes: [QUOTE], title: "Late payment", text: "You must pay ₹500 for every instalment that is late." } : { english: "" }) as never;
    });
    made.sarvam.score.mockImplementation((async (_state: unknown, questions: Record<string, string>) =>
      Object.fromEntries(Object.keys(questions).map((name) => [name, name === "asksWhy" ? 0 : name === "relevant" || name === "supported" || name === "about" ? 0.95 : meaning]))) as never);
    made.sarvam.translate.mockImplementation((async (text: string) => (text === "Late payment" ? "দেরিতে শোধ" : "দেরি হওয়া প্রতিটি কিস্তির জন্য আপনাকে ₹500 দিতে হবে।")) as never);
    return made;
  }
  const question = "একটা কিস্তি দেরি হলে কী হবে?";

  test("is answered from the terms, in the same language", async () => {
    const { deps, sarvam } = asking();
    const asked = await askInSession(deps, (await begin(deps)).id, { question });
    expect(asked).toMatchObject({ question, outcome: "answered", quotes: [QUOTE], line: { title: "দেরিতে শোধ", text: "দেরি হওয়া প্রতিটি কিস্তির জন্য আপনাকে ₹500 দিতে হবে।" } });
    const [system] = sarvam.chat.mock.calls[0]!;
    expect(system).toContain("in Bengali");
    expect(system).not.toContain("English, Hindi or Marathi");
    // Prism judges the question in English, not in words that it may not know.
    expect(sarvam.score.mock.calls[0]![0 as never]).toMatchObject({ question: "What if I pay one instalment late?" });
  });

  test("shows only the line when the translation is doubted or changes a number", async () => {
    const doubted = asking({ meaning: 0.1 });
    expect(await askInSession(doubted.deps, (await begin(doubted.deps)).id, { question })).toMatchObject({ outcome: "line_only", quotes: [QUOTE], line: null });
    const changed = asking();
    changed.sarvam.translate.mockImplementation((async () => "আপনাকে ₹50 দিতে হবে।") as never);
    expect(await askInSession(changed.deps, (await begin(changed.deps)).id, { question })).toMatchObject({ outcome: "line_only", line: null });
  });

  test("says that voice or the reader is not working, and never makes up an answer", async () => {
    const { deps } = setup({ modelDown: true });
    await expect(askInSession(deps, (await begin(deps)).id, { question })).rejects.toEqual(failsWith("summary_unavailable"));
  });
});

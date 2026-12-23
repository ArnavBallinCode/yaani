import { describe, expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { askInSession, askPage, MAX_QUESTION } from "@/lib/ask";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import { answer, start, type Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { speakLine } from "@/lib/summary";
import type { View } from "@/lib/view";

const TERMS = publicDocs["udaan-loan-v1"].terms;
const FEE = /[^.\n]*processing fee of Rs\. 3,600[^.\n]*\./.exec(TERMS)![0].trim();
const reply = { quotes: [FEE], title: "Processing fee", text: "A fee of Rs. 3,600 is taken from the loan." };
const next = { action: "continue" } as const;
const failsWith = (code: string) => expect.objectContaining({ code });

interface Setup {
  says?: Record<string, unknown>;
  scores?: { relevant?: number; supported?: number; same?: number };
  hindi?: { title: string; text: string };
  /** The second try, written from the line alone. */
  again?: { title: string; text: string };
  down?: boolean;
  hears?: string;
}
function setup({ says = reply, scores = {}, hindi, again, down, hears = "" }: Setup = {}) {
  const sent: string[] = [];
  const all = { relevant: 0.9, supported: 0.9, same: 0.9, ...scores };
  const sarvam: Sarvam = {
    transcribe: async () => ({ original: hears, english: hears }),
    judge: async () => ({}),
    async chat(system, user) {
      if (down) throw new SarvamError("no_credits", 402);
      if (system.includes("nothing but the line")) return again ? { ...again } : {};
      if (system.startsWith("Translate")) return { points: [hindi] };
      sent.push(user);
      return says;
    },
    score: async (_, questions) => Object.fromEntries(Object.keys(questions).map((name) => [name, all[name as keyof typeof all]])) as never,
    speak: async () => new Uint8Array([1]),
  };
  const deps: Deps = { db: memoryStore(), sarvam, now: () => Date.parse("2026-12-27T10:00:00Z") };
  return { deps, sent };
}
async function at(deps: Deps, steps: number, lang = "en"): Promise<View> {
  let view = await start(deps, { sitekey: "demo_loan", docId: "udaan-loan-v1", lang, parent: "https://udaan-sample-finance.netlify.app" });
  for (let i = 0; i < steps; i++) view = await answer(deps, view.id, i === 0 ? { turn: view.turn, text: "80,000" } : { turn: view.turn, ...next });
  return view;
}
/** Asks on the first explanation, where nothing is waiting for an answer. */
async function ask(options: Setup, question = "Is there any fee?", lang = "en") {
  const { deps, sent } = setup(options);
  const view = await at(deps, 2, lang);
  return { asked: await askInSession(deps, view.id, { question }), deps, sent };
}

describe("a question beside a check", () => {
  test("is answered with the document's own line, and the voice can say it", async () => {
    const { asked, deps, sent } = await ask({});
    expect(asked).toMatchObject({ outcome: "answered", quotes: [FEE], line: { text: reply.text } });
    expect(JSON.parse(sent[0]!)).toMatchObject({ question: "Is there any fee?", document: TERMS });
    await expect(speakLine(deps, { lang: "en", ...asked.line! })).resolves.toBeInstanceOf(Uint8Array);
  });

  test("a line that is not in the terms is never shown", async () => {
    const { asked } = await ask({ says: { ...reply, quotes: ["You may skip any payment without a charge."] } });
    expect(asked).toMatchObject({ outcome: "not_found", quotes: [], line: null });
  });

  test("a number that is not in the line drops the explanation and keeps the line", async () => {
    for (const text of ["You get Rs. 76,400 in your bank.", "The fee is Rs. 3,000.", "The fee is 3%."]) {
      expect((await ask({ says: { ...reply, text } })).asked).toMatchObject({ outcome: "line_only", quotes: [FEE], line: null });
    }
  });

  test("an unsupported explanation is dropped, and a line about something else is not an answer", async () => {
    expect((await ask({ scores: { supported: 0.3 } })).asked).toMatchObject({ outcome: "line_only", line: null });
    expect((await ask({ scores: { relevant: 0.2 } })).asked).toMatchObject({ outcome: "not_found", quotes: [] });
    expect((await ask({ says: { quotes: [] } })).asked.outcome).toBe("not_found");
    expect((await ask({ says: {} })).asked.outcome).toBe("not_found");
  });

  test("an explanation with a number from elsewhere is written again from the line, and checked again", async () => {
    const says = { ...reply, text: "You get Rs. 76,400 in your bank." };
    const again = { title: "Processing fee", text: "They take Rs. 3,600 first." };
    expect((await ask({ says, again })).asked).toMatchObject({ outcome: "answered", line: { text: again.text } });
    expect((await ask({ says, again, scores: { supported: 0.3 } })).asked).toMatchObject({ outcome: "line_only", line: null });
    expect((await ask({ says, again: { ...again, text: "They take Rs. 6,300 first." } })).asked).toMatchObject({ outcome: "line_only", line: null });
  });

  test("Hindi is used only if its translation holds", async () => {
    const good = { title: "प्रोसेसिंग फ़ीस", text: "लोन में से 3,600 रुपये की फ़ीस कटती है।" };
    expect((await ask({ hindi: good }, "कोई फ़ीस है?", "hi")).asked).toMatchObject({ outcome: "answered", line: { text: good.text } });
    expect((await ask({ hindi: { ...good, text: "लोन में से 6,300 रुपये की फ़ीस कटती है।" } }, "कोई फ़ीस है?", "hi")).asked).toMatchObject({ outcome: "line_only", quotes: [FEE], line: null });
  });

  test("while a question is open, anything it does not ask about is answered in full", async () => {
    const LATE = /[^.\n]*Rs\. 500[^.\n]*\./.exec(TERMS)![0].trim();
    const says = { quotes: [LATE], title: "Paying late", text: "Each missed instalment costs Rs. 500." };
    const { deps } = setup({ says });
    let view = await at(deps, 5);
    expect(await askInSession(deps, view.id, { question: "What if I pay late?" })).toMatchObject({ outcome: "answered", line: { text: says.text } });
    // The next check asks about exactly this, so now it would be the answer.
    view = await answer(deps, view.id, { turn: view.turn, text: "3600 short" });
    expect(view.step.id).toBe("check2");
    expect(await askInSession(deps, view.id, { question: "What if I pay late?" })).toMatchObject({ outcome: "question_open", quotes: [LATE], line: null });
    const guessing = await at(deps, 0);
    expect(await askInSession(deps, guessing.id, { question: "What if I pay late?" })).toMatchObject({ outcome: "answered" });
  });

  test("while a question is open its own line is shown but never explained, and nothing is counted", async () => {
    const { deps } = setup();
    const view = await at(deps, 5);
    expect(view.step.kind).toBe("check");
    expect(await askInSession(deps, view.id, { question: "Will it cover 80,000?" })).toMatchObject({ outcome: "question_open", quotes: [FEE], line: null });
    // The turn has not moved, so the person's answer still goes through.
    expect((await answer(deps, view.id, { turn: view.turn, text: "yes, I understood" })).turn).toBe(view.turn + 1);
  });

  test("before the guess, a line that gives the answer away is held back", async () => {
    const ARRIVES = /[^.\n]*will receive Rs\. 76,400[^.\n]*\./.exec(TERMS)![0].trim();
    for (const options of [{ says: { ...reply, quotes: [ARRIVES] } }, { says: reply }, { down: true }]) {
      const { deps } = setup(options);
      const view = await at(deps, 0);
      expect(view.step.kind).toBe("guess");
      const asked = await askInSession(deps, view.id, { question: "What is the processing fee?" });
      expect(asked).toMatchObject({ outcome: "wait", quotes: [], line: null });
      expect(JSON.stringify(asked)).not.toContain("76,400");
    }
  });

  test("without Sarvam a sample still shows the line that code knows, and says so when there is none", async () => {
    expect((await ask({ down: true }, "What is the processing fee?")).asked).toMatchObject({ outcome: "line_only", quotes: [expect.stringContaining("3,600")], line: null });
    await expect(ask({ down: true }, "Who is the owner?")).rejects.toEqual(failsWith("summary_unavailable"));
  });

  test("can be spoken, and silence is not a question", async () => {
    const audio = new Blob(["sound"], { type: "audio/webm" });
    const { deps } = setup({ hears: "Is there a fee?" });
    const view = await at(deps, 2);
    expect(await askInSession(deps, view.id, { audio })).toMatchObject({ question: "Is there a fee?", outcome: "answered" });
    const quiet = setup({ hears: "" });
    await expect(askInSession(quiet.deps, (await at(quiet.deps, 2)).id, { audio })).rejects.toEqual(failsWith("not_heard"));
  });

  test("bad questions and unknown sessions are refused", async () => {
    for (const question of ["", "?!", "a".repeat(MAX_QUESTION + 1)]) await expect(ask({}, question)).rejects.toEqual(failsWith("bad_request"));
    await expect(askInSession(setup().deps, "x".repeat(32), { question: "Any fee?" })).rejects.toEqual(failsWith("not_found"));
  });
});

describe("a question about any page", () => {
  const LEAVE = "If you leave within 12 months, a cancellation fee of Rs. 999 applies.";
  const says = { quotes: [LEAVE], title: "Fee to leave", text: "You pay Rs. 999 if you leave within 12 months." };

  test("is answered from the page", async () => {
    const { deps } = setup({ says });
    expect(await askPage(deps, { text: `Welcome.\n${LEAVE}`, question: "Can I leave?", lang: "en" })).toMatchObject({ outcome: "answered", quotes: [LEAVE] });
  });

  test("every part of a long page is searched", async () => {
    const { deps, sent } = setup({ says });
    const text = `${"Enjoy the music in every room. ".repeat(1_800)}\n${LEAVE}`;
    expect(await askPage(deps, { text, question: "Can I leave?", lang: "en" })).toMatchObject({ quotes: [LEAVE] });
    expect(sent.length).toBeGreaterThan(1);
  });

  test("bad input is refused, and a failure is not hidden", async () => {
    const { deps } = setup();
    for (const input of [{ question: "Any fee?", lang: "en" }, { text: LEAVE, question: "Any fee?", lang: "fr" }, { text: LEAVE, lang: "en" }]) await expect(askPage(deps, input)).rejects.toEqual(failsWith("bad_request"));
    await expect(askPage(setup({ down: true }).deps, { text: LEAVE, question: "Any fee?", lang: "en" })).rejects.toEqual(failsWith("summary_unavailable"));
  });
});

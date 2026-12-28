import { describe, expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { askInSession, askPage, MAX_QUESTION, promisesMoneyBack } from "@/lib/ask";
import { askText } from "@/lib/ask-text";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import { answer, start, type Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { speakLine } from "@/lib/summary";
import { MAX_EARLIER } from "@/lib/summary-view";
import type { View } from "@/lib/view";

const TERMS = publicDocs["udaan-loan-v1"].terms;
const FEE = /[^.\n]*processing fee of Rs\. 3,600[^.\n]*\./.exec(TERMS)![0].trim();
const reply = { quotes: [FEE], title: "Processing fee", text: "A fee of Rs. 3,600 is taken from the loan." };
const next = { action: "continue" } as const;
const failsWith = (code: string) => expect.objectContaining({ code });

interface Setup {
  says?: Record<string, unknown>;
  scores?: { relevant?: number; supported?: number; same?: number; about?: number; asksWhy?: number; givesReason?: number };
  hindi?: { title: string; text: string };
  /** The second try, written from the line alone. */
  again?: { title: string; text: string };
  down?: boolean;
  hears?: string;
}
function setup({ says = reply, scores = {}, hindi, again, down, hears = "" }: Setup = {}) {
  const sent: string[] = [];
  const judged: Record<string, string>[] = [];
  const all = { relevant: 0.9, supported: 0.9, same: 0.9, about: 0.9, asksWhy: 0.1, givesReason: 0.1, ...scores };
  const sarvam: Sarvam = {
    pick: async () => ({}),
    weigh: async () => ({ options: {}, doubts: {} }),
    transcribe: async () => ({ original: hears, english: hears }), hear: async () => ({ text: hears, code: null }),
    judge: async () => ({}), meanings: async () => ({ roles: {}, doubts: {} }), read: async () => "", translate: async () => "",
    async chat(system, user) {
      if (down) throw new SarvamError("no_credits", 402);
      if (system.includes("nothing but the line")) return again ? { ...again } : {};
      if (system.startsWith("Translate")) return { points: [hindi] };
      sent.push(user);
      return says;
    },
    score: async (state, questions) => (judged.push(state), Object.fromEntries(Object.keys(questions).map((name) => [name, all[name as keyof typeof all]])) as never),
    speak: async () => new Uint8Array([1]),
    dictate: async () => ({ heard: "", clean: "" }),
  };
  const deps: Deps = { db: memoryStore(), sarvam, now: () => Date.parse("2026-12-27T10:00:00Z") };
  return { deps, sent, judged };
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

describe("memory", () => {
  const COOLING = /[^.\n]*may cancel within 5 days[^.\n]*\./.exec(TERMS)![0].trim();
  const earlier = [{ question: "Do I get the fee back if I cancel?", quotes: [FEE] }];

  test("earlier questions, their lines and what Yaani was explaining go with the next question", async () => {
    const { deps, sent, judged } = setup({ says: { ...reply, asked: "Why is the processing fee charged?" } });
    const view = await at(deps, 1);
    await askInSession(deps, view.id, { question: "Why?", earlier });
    expect(JSON.parse(sent[0]!)).toMatchObject({ question: "Why?", context: { earlier, explaining: view.quotes } });
    // "Why?" on its own cannot be judged, so the full question is.
    expect(judged[0]).toMatchObject({ question: "Why is the processing fee charged?" });
  });

  test("the person sees their own words, and nothing they asked is stored", async () => {
    const { deps } = setup({ says: { ...reply, asked: "Why is the processing fee charged?" } });
    const view = await at(deps, 2);
    expect(await askInSession(deps, view.id, { question: "Why?", earlier })).toMatchObject({ question: "Why?", outcome: "answered" });
    expect(JSON.stringify(await deps.db.get(`sessions/${view.id}`))).not.toContain("Why?");
  });

  test("a remembered line that is not in the terms is left out", async () => {
    const { deps, sent } = setup();
    const view = await at(deps, 2);
    await askInSession(deps, view.id, { question: "Why?", earlier: [{ question: "Any fee?", quotes: ["There is no fee at all, ever."] }] });
    expect(JSON.parse(sent[0]!).context.earlier).toEqual([{ question: "Any fee?", quotes: [] }]);
  });

  test("memory cannot open a line that is held back", async () => {
    const { deps } = setup({ says: { ...reply, asked: "What reaches my bank?" } });
    expect(await askInSession(deps, (await at(deps, 0)).id, { question: "And that?", earlier })).toMatchObject({ outcome: "wait", quotes: [], line: null });
    expect(await askInSession(deps, (await at(deps, 5)).id, { question: "And that?", earlier })).toMatchObject({ outcome: "question_open", line: null });
  });

  test("bad memory is refused", async () => {
    const { deps } = setup();
    const { id } = await at(deps, 2);
    for (const bad of ["x", [null], [{ question: "" }], Array(MAX_EARLIER + 1).fill(earlier[0])]) await expect(askInSession(deps, id, { question: "Why?", earlier: bad })).rejects.toEqual(failsWith("bad_request"));
  });

  test("a spoken question and a question about a page remember too", async () => {
    const { deps, sent } = setup({ hears: "Why?" });
    await askInSession(deps, (await at(deps, 2)).id, { audio: new Blob(["sound"]), earlier });
    await askPage(deps, { text: TERMS, question: "Why?", lang: "en", earlier });
    for (const user of sent) expect(JSON.parse(user)).toMatchObject({ question: "Why?", context: { earlier } });
  });

  test("a question that stops the voice leans on the lines being read, if they are really there", async () => {
    const { deps, sent } = setup();
    await askPage(deps, { text: TERMS, question: "Why?", lang: "en", explaining: [FEE, "There is no fee at all, ever."] });
    expect(JSON.parse(sent[0]!).context.explaining).toEqual([FEE]);
    await expect(askPage(deps, { text: TERMS, question: "Why?", lang: "en", explaining: "x" })).rejects.toEqual(failsWith("bad_request"));
  });

  test("an answer can use a third line, such as a way out", async () => {
    const LATE = /[^.\n]*Rs\. 500[^.\n]*\./.exec(TERMS)![0].trim();
    expect((await ask({ says: { ...reply, quotes: [FEE, COOLING, LATE] } })).asked.quotes).toEqual([FEE, COOLING, LATE]);
  });
});

describe("why", () => {
  const why = { asksWhy: 0.9, givesReason: 0.1, relevant: 0.2, about: 0.9 };

  test("says so when the terms give no reason, then says what they do state", async () => {
    const { asked, deps } = await ask({ scores: why }, "Why is there a fee?");
    expect(asked).toMatchObject({ outcome: "answered", quotes: [FEE], line: { text: `${askText.en.no_reason} ${reply.text}` } });
    await expect(speakLine(deps, { lang: "en", ...asked.line! })).resolves.toBeInstanceOf(Uint8Array);
  });

  test("says it in the person's language", async () => {
    const hindi = { title: "प्रोसेसिंग फ़ीस", text: "लोन में से 3,600 रुपये की फ़ीस कटती है।" };
    expect((await ask({ scores: why, hindi }, "फ़ीस क्यों है?", "hi")).asked.line!.text).toBe(`${askText.hi.no_reason} ${hindi.text}`);
  });

  test("a reason that is in the terms is just given, and a line about something else is still not an answer", async () => {
    expect((await ask({ scores: { ...why, givesReason: 0.9, relevant: 0.9 } }, "Why?")).asked.line!.text).toBe(reply.text);
    expect((await ask({ scores: { ...why, about: 0.2 } }, "Why?")).asked.outcome).toBe("not_found");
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

  test("an answer that misreads a grace period or a death is written again, or only its line is shown", async () => {
    const LAPSE = "If any premium remains unpaid after the grace period of 30 days, the policy will lapse.";
    const COVER = "Sum Assured on Death ₹ 500,000.00";
    for (const [quote, text, right] of [
      [LAPSE, "If you do not pay within 30 days after the grace period, the policy ends.", "If you do not pay within the grace period of 30 days, the policy ends."],
      [COVER, "If they pay out because of your death, they give you ₹5,00,000.", "If the insured person dies, the family gets ₹5,00,000."],
    ] as const) {
      const ask = (again?: { title: string; text: string }) =>
        askPage(setup({ says: { quotes: [quote], title: "Your policy", text }, ...(again ? { again } : {}) }).deps, { text: `Welcome.\n${quote}`, question: "What happens then?", lang: "en" });
      expect(await ask({ title: "Your policy", text: right }), text).toMatchObject({ outcome: "answered", line: { text: right } });
      expect(await ask({ title: "Your policy", text }), text).toMatchObject({ outcome: "line_only", quotes: [quote], line: null });
    }
  });

  test("bad input is refused, and a failure is not hidden", async () => {
    const { deps } = setup();
    for (const input of [{ question: "Any fee?", lang: "en" }, { text: LEAVE, question: "Any fee?", lang: "fr" }, { text: LEAVE, lang: "en" }]) await expect(askPage(deps, input)).rejects.toEqual(failsWith("bad_request"));
    await expect(askPage(setup({ down: true }).deps, { text: LEAVE, question: "Any fee?", lang: "en" })).rejects.toEqual(failsWith("summary_unavailable"));
  });
});

describe("money that goes the wrong way", () => {
  const COOLING = /The borrower may cancel[^\n]*/.exec(TERMS)![0].trim();
  // Real replies from Sarvam. Prism passed all of them.
  test.each([
    "If you cancel within 5 days of receiving the money, you get back the principal plus interest for the days used, and no other charge applies.",
    "If you cancel within 5 days of receiving the money, you get the principal back but must pay interest for the days you used it.",
    "If you cancel, the principal will be refunded.",
  ])("is caught: %s", (text) => expect(promisesMoneyBack(text, COOLING)).toBe(true));
  test.each([
    ["You must return the principal with interest for the days used.", COOLING],
    ["You can cancel within 5 days of receiving the money by returning the principal.", COOLING],
    ["You will not get the processing fee of Rs. 3,600 back because it is not refundable.", FEE],
    ["You get the full Rs. 999 back.", "If you cancel within 7 days, we will refund the full fee of Rs. 999."],
    ["You get the premium back.", "You may return the policy within 30 days and get the premium back."],
    ["You get your deposit back.", "The deposit will be returned to the customer within 30 days."],
  ])("is not seen in: %s", (text, source) => expect(promisesMoneyBack(text, source)).toBe(false));
  test("a line that is not refundable is no promise of a refund", () => expect(promisesMoneyBack("You get the fee back.", FEE)).toBe(true));

  const wrong = { quotes: [COOLING], title: "Cancelling", text: "If you cancel within 5 days, you get the principal back." };
  test("such an answer is written again from the line", async () => {
    const { deps } = setup({ says: wrong, again: { title: "Cancelling", text: "You can cancel within 5 days by returning the principal." } });
    expect(await askInSession(deps, (await at(deps, 1)).id, { question: "Can I cancel?" })).toMatchObject({ outcome: "answered", line: { text: "You can cancel within 5 days by returning the principal." } });
  });
  test("and only the line is shown if the second try says it too", async () => {
    const { deps } = setup({ says: wrong, again: wrong });
    expect(await askInSession(deps, (await at(deps, 1)).id, { question: "Can I cancel?" })).toMatchObject({ outcome: "line_only", quotes: [COOLING], line: null });
  });
  test("a made-up reason is dropped when the terms give none", async () => {
    const { deps } = setup({ says: { ...reply, text: "They take the fee because it is not refundable." }, scores: { asksWhy: 0.9, about: 0.4 }, again: { title: "Processing fee", text: "They take a fee of Rs. 3,600." } });
    expect(await askInSession(deps, (await at(deps, 1)).id, { question: "Why?" })).toMatchObject({ outcome: "answered", line: { text: `${askText.en.no_reason} They take a fee of Rs. 3,600.` } });
  });
});

describe("a good answer that says a little too much", () => {
  const COOLING = /The borrower may cancel[^\n]*/.exec(TERMS)![0].trim();
  const only = (wanted: string): Partial<Sarvam> => ({
    score: async (state, questions) => Object.fromEntries(Object.keys(questions).map((name) => [name, name === "supported" ? (state.explanation === wanted ? 0.9 : 0.1) : name === "asksWhy" ? 0.1 : 0.9])) as never,
  });
  test("keeps its first sentence", async () => {
    const { deps } = setup({ says: { quotes: [FEE], title: "Fee", text: "No, you do not get the fee back. You can also cancel within 5 days." } });
    Object.assign(deps.sarvam, only("No, you do not get the fee back."));
    expect(await askInSession(deps, (await at(deps, 1)).id, { question: "Do I get it back?" })).toMatchObject({ outcome: "answered", line: { text: "No, you do not get the fee back." } });
  });
  test("does not cut a sentence at Rs.", async () => {
    const { deps } = setup({ says: { quotes: [FEE], title: "Fee", text: "They take Rs. 3,600 from the loan. You can also cancel." } });
    Object.assign(deps.sarvam, only("They take Rs. 3,600 from the loan."));
    expect(await askInSession(deps, (await at(deps, 1)).id, { question: "What is taken?" })).toMatchObject({ line: { text: "They take Rs. 3,600 from the loan." } });
  });
  const after = { asked: "Can I cancel after 10 days?", quotes: [COOLING], title: "Cancelling", text: "No. You cannot cancel after 10 days, only within 5 days." };
  test.each(["And after 10 days?", "और दस दिन बाद?"])("may repeat the time in: %s", async (question) => {
    const { deps } = setup({ says: after });
    expect(await askInSession(deps, (await at(deps, 1)).id, { question })).toMatchObject({ outcome: "answered", line: { text: after.text } });
  });
  test("but not a time or an amount that nobody gave", async () => {
    for (const [question, text] of [["And later?", after.text], ["And after 10 days for 500?", "You must pay Rs. 500."]]) {
      const { deps } = setup({ says: { ...after, text } });
      expect(await askInSession(deps, (await at(deps, 1)).id, { question })).toMatchObject({ outcome: "line_only", line: null });
    }
  });
});

test("a start that is not a real day is refused", async () => {
  const { deps } = setup();
  for (const start of ["2015-02-30", "yesterday", 2015, null]) await expect(askPage(deps, { text: TERMS, lang: "en", question: "When?", start })).rejects.toEqual(failsWith("bad_request"));
});

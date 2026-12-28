import { publicDocs } from "@yaani/core";
import { expect, test } from "vitest";
import { addsLimit } from "@/lib/ask";
import { compare, hearTold } from "@/lib/compare";
import { SAMPLE_PAPER } from "@/lib/compare-text";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import type { Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";

const PREMIUM = "The policyholder must pay a premium of Rs. 50,000 every year for 10 years.";
const LEAVE = "A policy surrendered in the third year pays 35% of the total premiums paid.";
const PAPER = `1. Premium. ${PREMIUM}\n2. Surrender. ${LEAVE}\n3. Term. The policy matures at the end of 15 years.`;
const TOLD = "Pay 50,000 a year for 5 years and take it out any time.";
const failsWith = (code: string) => expect.objectContaining({ code });

interface Line { quotes: string[]; title?: string; text?: string }
interface Setup {
  told?: string;
  claims?: { said: string; claim: string }[];
  questions?: { said: string; question: string }[];
  /** What the paper says to a question. */
  reply?: Line;
  paper?: string;
  lines?: Line[];
  /** Prism's scores for one claim, by its English sentence. */
  scores?: Record<string, Partial<Record<"faithful" | "agrees" | "surprise" | "about" | "supported" | "asks" | "wants" | "relevant", number>>>;
  /** What Prism says was asked, by the question in English. */
  picks?: Record<string, Partial<Record<"pays" | "gets" | "both" | "gain" | "death" | "ends" | "start" | "other", number>>>;
  again?: { title: string; text: string };
  hindi?: { title: string; text: string }[];
  down?: boolean;
  hears?: string;
  /** What Dictate makes of the recording. Without it, Dictate is down. */
  dictates?: { heard: string; clean: string };
  /** What the second model finds. Without it, that model is down. */
  second?: Line[];
}
function setup({ claims = [], questions = [], reply, lines = [], scores = {}, picks = {}, again, hindi, down, hears = "", dictates, second }: Setup) {
  const chats: string[] = [];
  const reread: string[] = [];
  const fail = () => { if (down) throw new SarvamError("timeout"); };
  const sarvam = {
    transcribe: async () => (fail(), { original: hears, english: "" }),
    dictate: async () => {
      if (!dictates) throw new SarvamError("busy");
      return dictates;
    },
    async chat(system: string, user: string, model?: string) {
      fail();
      if (model) {
        reread.push(...(JSON.parse(user) as { claims: { claim: string }[] }).claims.map(({ claim }) => claim));
        if (!second) throw new SarvamError("busy");
        return { lines: second.map((line, id) => ({ id, ...line })) };
      }
      const kind = system.includes("nothing but the line") ? "again" : system.startsWith("Translate") ? "translate" : system.includes("was told by") ? "claims" : system.includes("want to know about the deal") ? "questions" : system.startsWith("You answer a question") ? "answer" : "lines";
      chats.push(kind);
      return { again: again ?? {}, translate: { points: hindi }, claims: { claims }, questions: { questions }, answer: { asked: "", ...reply }, lines: { lines: lines.map((line, id) => ({ id, ...line })) } }[kind];
    },
    pick: async ({ question = "" }: Record<string, string>) => picks[question] ?? { other: 0.9 },
    async score(state: Record<string, string>, questions: Record<string, string>) {
      const mine = { faithful: 0.9, agrees: 0.1, surprise: 0.1, about: 0.9, supported: 0.9, same: 0.9, asks: 0.9, wants: 0.9, relevant: 0.9, asksWhy: 0.1, givesReason: 0.9, ...scores[state.claim ?? state.english ?? state.question ?? ""] };
      return Object.fromEntries(Object.keys(questions).map((name) => [name, mine[name as keyof typeof mine]]));
    },
  } as unknown as Sarvam;
  return { chats, reread, deps: { db: memoryStore(), sarvam, now: Date.now } satisfies Deps };
}
const run = (options: Setup, lang = "en") => compare(setup(options).deps, { told: options.told ?? TOLD, paper: options.paper ?? PAPER, lang });

const years = { said: "50,000 a year for 5 years", claim: "The customer pays Rs. 50,000 every year for 5 years." };
const anyTime = { said: "take it out any time", claim: "The customer can take the money out at any time." };
const premium: Line = { quotes: [PREMIUM], title: "Premium", text: "You pay Rs. 50,000 every year for 10 years." };
const leave: Line = { quotes: [LEAVE], title: "Leaving early", text: "If you leave in the third year, you get 35% of what you paid." };

test("shows what was said beside the paper's own line", async () => {
  const { points } = await run({ claims: [years], lines: [premium], scores: { [years.claim]: { surprise: 0.95 } } });
  expect(points).toEqual([{ said: years.said, verdict: "different", quotes: [PREMIUM], line: expect.objectContaining({ title: "Premium", signature: expect.any(String) }),
    say: expect.objectContaining({ title: "Promise 1: Premium", text: `The paper says something else. ${premium.text}` }) }]);
});
test("a surprise wins over agreement, so a costly exit is never called the same", async () => {
  const { points } = await run({ claims: [anyTime], lines: [leave], scores: { [anyTime.claim]: { agrees: 0.77, surprise: 0.9 } } });
  expect(points[0]!.verdict).toBe("different");
});
test("half a surprise is not agreement either", async () => {
  const { points } = await run({ claims: [anyTime], lines: [leave], scores: { [anyTime.claim]: { agrees: 0.8, surprise: 0.45 } } });
  expect(points[0]).toMatchObject({ verdict: "missing", quotes: [LEAVE] });
});
test("the same needs every number to be in the line", async () => {
  const { points } = await run({ claims: [years], lines: [premium], scores: { [years.claim]: { agrees: 0.95 } } });
  expect(points[0]!.verdict).toBe("missing");
});
test("a promise the paper never mentions has no line", async () => {
  const watch = { said: "any time", claim: "The customer gets a free watch." };
  expect((await run({ claims: [watch], lines: [{ quotes: [] }] })).points).toEqual([{ said: "any time", verdict: "missing", quotes: [], line: null, say: expect.objectContaining({ title: "Promise 1" }) }]);
  expect((await run({ claims: [watch], lines: [premium], scores: { [watch.claim]: { surprise: 0.9, about: 0.05 } } })).points[0]).toMatchObject({ verdict: "missing", quotes: [] });
});
test("drops words nobody said, a changed claim and a line the paper does not have", async () => {
  expect((await run({ claims: [{ said: "it doubles in a year", claim: "It doubles." }], lines: [premium] })).points).toEqual([]);
  // Prism decides whenever the numbers alone do not: another fact, another number, or a "not".
  for (const changed of [
    { ...anyTime, claim: "The customer can never take the money out." }, { ...years, claim: "The customer pays Rs. 50,000 every year for 15 years." },
    { ...years, claim: "The customer does not pay Rs. 50,000 every year for 5 years." },
  ]) expect((await run({ claims: [changed], lines: [premium], scores: { [changed.claim]: { faithful: 0.04 } } })).points, changed.claim).toEqual([]);
  expect((await run({ claims: [years], lines: [{ quotes: ["You pay for 7 years."] }] })).points[0]).toMatchObject({ verdict: "missing", quotes: [] });
});
test("an explanation with a new limit, or the wrong person leaving, is written again or left out", async () => {
  const scores = { [anyTime.claim]: { surprise: 0.9 } };
  for (const text of ["You get up to 35% of what you paid.", "If they surrender the policy in the third year, you get 35%."]) {
    expect((await run({ claims: [anyTime], lines: [{ ...leave, text }], scores })).points[0]).toMatchObject({ verdict: "different", line: null });
    expect((await run({ claims: [anyTime], lines: [{ ...leave, text }], scores, again: { title: "Leaving early", text: leave.text! } })).points[0]!.line?.text).toBe(leave.text);
  }
});
test("an explanation that gives more time than the grace period is written again or left out", async () => {
  const lapse = "If any premium remains unpaid after the grace period of 30 days, the policy will lapse and no benefits would be payable.";
  const late = { said: "50,000 a year", claim: "The customer can be late with a premium." };
  const setUp = {
    claims: [late], paper: `${PAPER}\n${lapse}`, scores: { [late.claim]: { surprise: 0.9 } },
    lines: [{ quotes: [lapse], title: "Paying late", text: "You must pay within 30 days after the grace period." }],
  };
  expect((await run(setUp)).points[0]).toMatchObject({ verdict: "different", line: null });
  const again = { title: "Paying late", text: "You must pay within the grace period of 30 days, or the policy ends." };
  expect((await run({ ...setUp, again })).points[0]!.line?.text).toBe(again.text);
});
test("differences come first, and one call translates every point", async () => {
  const end = { said: "a year", claim: "The policy ends after 15 years." };
  const { deps, chats } = setup({
    claims: [end, years], lines: [{ quotes: ["The policy matures at the end of 15 years."], title: "Term", text: "It ends after 15 years." }, premium],
    scores: { [end.claim]: { agrees: 0.9 }, [years.claim]: { surprise: 0.9 } },
    hindi: [{ title: "अवधि", text: "ये 15 साल बाद ख़त्म होती है।" }, { title: "प्रीमियम", text: "आप 10 साल तक हर साल ₹50,000 देते हैं।" }],
  });
  const { points } = await compare(deps, { told: TOLD, paper: PAPER, lang: "hi" });
  expect(points.map(({ verdict, line }) => [verdict, line?.title])).toEqual([["different", "प्रीमियम"], ["same", "अवधि"]]);
  expect(chats.filter((kind) => kind === "translate")).toHaveLength(1);
});
test("a heading brings its paragraph, and the same promise twice shows once", async () => {
  const again = { said: "for 5 years", claim: "The customer pays for 5 years." };
  const surprise = { surprise: 0.9 };
  const { points } = await run({ claims: [again, years], lines: [{ quotes: ["Premium."] }, { quotes: ["Premium."] }], scores: { [again.claim]: surprise, [years.claim]: surprise } });
  expect(points.map(({ said, quotes }) => [said, quotes])).toEqual([[years.said, [`1. Premium. ${PREMIUM}`]]]);
});
test("small talk has no promises, bad input is refused, and a failure is said", async () => {
  expect(await run({})).toEqual({ points: [], answers: [], sums: null, partial: false });
  const { deps } = setup({});
  for (const input of [{ told: "", paper: PAPER, lang: "en" }, { told: TOLD, paper: "", lang: "en" }, { told: TOLD, paper: PAPER, lang: "ta" }]) {
    await expect(compare(deps, input)).rejects.toEqual(failsWith("bad_request"));
  }
  await expect(run({ down: true })).rejects.toEqual(failsWith("summary_unavailable"));
});
test("a reply without its list is a failure, not a paper that says nothing", async () => {
  const { deps } = setup({ claims: [years] });
  const chat = deps.sarvam.chat;
  deps.sarvam.chat = async (system, user) => { const reply = await chat(system, user); return "lines" in reply ? {} : reply; };
  await expect(compare(deps, { told: TOLD, paper: PAPER, lang: "en" })).rejects.toEqual(failsWith("summary_unavailable"));
});
test("a second model reads the paper again, but only for a promise that the first found nothing about", async () => {
  const { deps, reread } = setup({ claims: [years, anyTime], lines: [premium, { quotes: [] }], second: [leave], scores: { [years.claim]: { surprise: 0.9 }, [anyTime.claim]: { surprise: 0.9 } } });
  const { points } = await compare(deps, { told: TOLD, paper: PAPER, lang: "en" });
  expect(reread).toEqual([anyTime.claim]);
  expect(points.map(({ said, verdict, quotes }) => [said, verdict, quotes])).toEqual([[years.said, "different", [PREMIUM]], [anyTime.said, "different", [LEAVE]]]);
  expect(points.every(({ twice }) => !twice)).toBe(true);
});
test("the second model has to pass the same checks", async () => {
  const scores = { [anyTime.claim]: { surprise: 0.9 } };
  const invented = await run({ claims: [anyTime], lines: [{ quotes: [] }], second: [{ quotes: ["You may leave whenever you like."] }], scores });
  expect(invented.points[0]).toMatchObject({ verdict: "missing", quotes: [], line: null, twice: true });
  const unrelated = await run({ claims: [anyTime], lines: [{ quotes: [] }], second: [premium], scores: { [anyTime.claim]: { surprise: 0.9, about: 0.05 } } });
  expect(unrelated.points[0]).toMatchObject({ verdict: "missing", quotes: [], twice: true });
});
test("says that two models looked only when both did", async () => {
  const { points } = await run({ claims: [anyTime], lines: [{ quotes: [] }] });
  expect(points).toEqual([{ said: anyTime.said, verdict: "missing", quotes: [], line: null, say: expect.anything() }]);
  expect(points[0]!.twice).toBeUndefined();
});
test("Dictate tidies what was said, but never changes a number", async () => {
  const audio = new Blob(["x"], { type: "audio/webm" });
  const heard = "um he said he said pay 50,000 for 5 years";
  const told = async (dictates: Setup["dictates"], hears = "") => (await hearTold(setup({ ...(dictates ? { dictates } : {}), hears }).deps, audio, "en")).text;
  expect(await told({ heard, clean: "He said pay 50,000 for 5 years." })).toBe("He said pay 50,000 for 5 years.");
  expect(await told({ heard, clean: "He said pay 15,000 for 5 years." })).toBe(heard);
  expect(await told(undefined, "from Saaras")).toBe("from Saaras");
  await expect(told({ heard: "", clean: "" })).rejects.toEqual(failsWith("not_heard"));
});
test("hears what the person was told, or says that it could not", async () => {
  const audio = new Blob(["x"], { type: "audio/webm" });
  expect(await hearTold(setup({ hears: "ये एफडी है" }).deps, audio, "hi")).toEqual({ text: "ये एफडी है" });
  await expect(hearTold(setup({ hears: " … " }).deps, audio, "hi")).rejects.toEqual(failsWith("not_heard"));
  await expect(hearTold(setup({ down: true }).deps, audio, "hi")).rejects.toEqual(failsWith("voice_unavailable"));
  await expect(hearTold(setup({}).deps, "x", "hi")).rejects.toEqual(failsWith("bad_request"));
});
test("a second try says who leaves and writes the year in words", async () => {
  const { points } = await run({
    claims: [anyTime], lines: [{ quotes: [LEAVE] }], scores: { [anyTime.claim]: { surprise: 0.9 } },
    again: { title: "Leaving early", text: "If they surrender the policy in the 3rd year, you get 35% of what you paid." },
  });
  expect(points[0]!.line?.text).toBe("If you surrender the policy in the third year, you get 35% of what you paid.");
});
test("knows a limit that the line does not have", () => {
  expect(addsLimit("You get up to 35%.", "It pays 35% of premiums.")).toBe(true);
  expect(addsLimit("You get up to 35%.", "It pays a maximum of 35%.")).toBe(false);
  expect(addsLimit("You must stay at least 6 months.", "The plan runs for 6 months.")).toBe(true);
  expect(addsLimit("You must stay at least 6 months.", "You may leave no earlier than 6 months.")).toBe(false);
});

/** The rows of a made-up policy schedule, and the general line of its leaflet that says less. */
const SCHEDULE = `Annual Survival Benefit ₹ 48,250.50\nAnnualised Premium ₹ 50,000.00\nPremium Paying Term 12 Years\nPayout Period Last 12 years of policy term\nPremium Paying Frequency Annual\nYou pay premiums for a limited period of 8 to 12 years.`;
const howLong = { said: "कितने साल तक पैसा जमा करना पड़ेगा", question: "How many years do I have to pay the premium?" };
const ASKED = `ये मेरे पिताजी की पॉलिसी है। ${howLong.said}?`;
const term: Line = { quotes: ["Premium Paying Term 12 Years"], title: "Years to pay", text: "You pay the premium for 12 years." };

test("answers what the person asked, in their own words, and not only what they were told", async () => {
  const { answers, points, sums } = await run({ told: ASKED, paper: SCHEDULE, questions: [howLong], reply: term, hindi: [{ title: "भरने के साल", text: "आप 12 साल तक प्रीमियम भरते हैं।" }] }, "hi");
  expect(points).toEqual([]);
  expect(answers).toEqual([expect.objectContaining({ question: howLong.said, quotes: term.quotes, outcome: "answered", say: expect.objectContaining({ title: "सवाल 1: भरने के साल", text: "आप 12 साल तक प्रीमियम भरते हैं।" }) })]);
  expect(sums).toMatchObject({ each: 50_000, times: 12, loan: null, total: 6_00_000, line: { text: expect.stringContaining("₹5,79,006") } });
});
test("code answers how much is paid and how much comes back, from the schedule's own rows", async () => {
  const getBack = { said: "अंत में कितना पैसा मिलेगा", question: "How much money will I get in the end?" };
  const told = `${howLong.said}? ${getBack.said}?`;
  const picks = { [howLong.question]: { pays: 0.9 }, [getBack.question]: { gets: 0.9 } };
  const { deps, chats } = setup({ questions: [howLong, getBack], reply: term, picks });
  const { answers, sums } = await compare(deps, { told, paper: SCHEDULE, lang: "hi" });
  expect(answers.map(({ question, quotes, line }) => [question, quotes, line?.title, line?.text])).toEqual([
    [howLong.said, ["Annualised Premium ₹ 50,000.00", "Premium Paying Term 12 Years"], "कितना भरना है", "आपको हर साल ₹50,000 भरने हैं, 12 साल तक। कुल मिलाकर ₹6,00,000।"],
    [getBack.said, ["Annual Survival Benefit ₹ 48,250.50", "Payout Period Last 12 years of policy term"], "कितना मिलेगा", "अगर सारे पैसे समय पर भरे जाएँ, तो: आपको हर साल ₹48,250.50 मिलेंगे, 12 साल तक। ये एक साथ नहीं मिलेंगे। कुल मिलाकर ₹5,79,006। बोनस इसमें नहीं जोड़ा है।"],
  ]);
  // No model wrote or translated any of it.
  expect(chats).toEqual(["questions", "claims"]);
  expect(sums).toMatchObject({ ask: { title: "अब आप बताइए" }, right: { text: "आप कुल ₹6,00,000 भरेंगे।" }, again: { text: expect.stringContaining("₹50,000") } });
  expect(sums!.again.text).not.toContain("₹6,00,000");
});
test("somebody who has stopped paying isn't asked for the full total", async () => {
  const back = { said: "क्या पैसा वापस मिलेगा", question: "Will I get my money back?" };
  const { answers, sums } = await run({ told: `2021 से पैसे नहीं भरे। ${back.said}?`, paper: SCHEDULE, questions: [back], reply: { quotes: [] }, picks: { [back.question]: { gets: 0.9 } } });
  expect(answers[0]!.line!.text).not.toContain("₹5,79,006");
  expect(sums).toBeNull();
});
test("one question about both sides gets both, and one about gaining gets the whole sum", async () => {
  const [inAll, gain] = [{ said: "कुल कितना भरना है और कितना मिलेगा", question: "How much do I pay in all, and what comes back?" }, { said: "क्या फ़ायदा होगा", question: "Will I gain from this?" }];
  const picks = { [inAll.question]: { both: 0.9 }, [gain.question]: { gain: 0.9 } };
  const { answers } = await run({ told: `${inAll.said}? ${gain.said}?`, paper: SCHEDULE, questions: [inAll, gain], reply: { quotes: [] }, picks });
  for (const figure of ["₹6,00,000", "₹5,79,006"]) expect(answers[0]!.line!.text).toContain(figure);
  expect(answers[1]!.line!.text).toContain("₹20,994 less than you paid");
});
test("how long it lasts is never answered with the premium, or guessed when the paper does not say", async () => {
  const lasts = { said: "ये पॉलिसी कितने साल की है", question: "How long is the policy?" };
  const { answers } = await run({ told: lasts.said, paper: SCHEDULE, questions: [lasts], reply: { quotes: [] }, picks: { [lasts.question]: { ends: 0.9 } } });
  expect(answers[0]).toMatchObject({ outcome: "not_found", quotes: [] });
});
test("a question nobody asked, or one that changed in English, is dropped", async () => {
  expect((await run({ told: ASKED, paper: SCHEDULE, questions: [{ said: "क्या ये सुरक्षित है", question: "Is it safe?" }], reply: term })).answers).toEqual([]);
  expect((await run({ told: ASKED, paper: SCHEDULE, questions: [howLong], reply: term, scores: { [howLong.question]: { asks: 0.1 } } })).answers).toEqual([]);
});
test("says so when the paper has no answer, and never uses a line that it does not have", async () => {
  for (const reply of [{ quotes: [] }, { ...term, quotes: ["Premium Paying Term 15 Years"] }]) {
    const { answers } = await run({ told: ASKED, paper: SCHEDULE, questions: [howLong], reply });
    expect(answers[0]).toMatchObject({ quotes: [], line: null, outcome: "not_found", say: { title: "Question 1", text: expect.stringContaining("couldn't find this") } });
  }
});
test("an answer with a number that is not in its line is not said", async () => {
  const { answers } = await run({ told: ASKED, paper: SCHEDULE, questions: [howLong], reply: { ...term, text: "You pay the premium for 15 years." } });
  expect(answers[0]).toMatchObject({ quotes: term.quotes, line: null, outcome: "line_only" });
});
test("a reply without its list of questions is a failure, not a person who asked nothing", async () => {
  const { deps } = setup({ claims: [years], lines: [premium] });
  const chat = deps.sarvam.chat;
  deps.sarvam.chat = async (system, user) => { const said = await chat(system, user); return "questions" in said ? {} : said; };
  await expect(compare(deps, { told: TOLD, paper: PAPER, lang: "en" })).rejects.toEqual(failsWith("summary_unavailable"));
});
test("a question is kept when the model leaves its English out, and a promise is never taken for one", async () => {
  const bare = { said: howLong.said } as typeof howLong;
  expect((await run({ told: ASKED, paper: SCHEDULE, questions: [bare], reply: term })).answers).toHaveLength(1);
  // Otherwise a promise listed as a question would hide every promise in it.
  const { points, answers } = await run({ questions: [{ said: TOLD } as typeof howLong], claims: [years], lines: [premium], scores: { [TOLD]: { wants: 0.08 }, [years.claim]: { surprise: 0.95 } } });
  expect(answers).toEqual([]);
  expect(points).toHaveLength(1);
});
test("a question is never shown as a promise that the paper breaks", async () => {
  const { points, answers } = await run({ told: ASKED, paper: SCHEDULE, questions: [howLong], reply: term, claims: [{ said: howLong.said, claim: "The customer pays the premium." }], lines: [term], scores: { "The customer pays the premium.": { surprise: 0.9 } } });
  expect(points).toEqual([]);
  expect(answers).toHaveLength(1);
});
test("an answer cannot turn yearly payments into one sum at the end", async () => {
  const big = "Sum Assured on Maturity ₹ 480,000.00";
  const atTheEnd: Line = { quotes: [big], title: "Money at the end", text: "You get Rs. 480,000 when the policy ends." };
  const { answers } = await run({ told: ASKED, paper: `${big}\n${SCHEDULE}`, questions: [howLong], reply: atTheEnd });
  expect(answers[0]!.line).toBeNull();
  expect(answers[0]!.quotes).toEqual(["Annual Survival Benefit ₹ 48,250.50", "Payout Period Last 12 years of policy term"]);
  const promise = { said: "ये मेरे पिताजी की पॉलिसी है", claim: "The customer gets Rs. 480,000 at the end." };
  const { points } = await run({ told: ASKED, paper: `${big}\n${SCHEDULE}`, claims: [promise], lines: [atTheEnd], scores: { [promise.claim]: { agrees: 0.95 } } });
  expect(points[0]).toMatchObject({ verdict: "missing", line: null });
});

const FOR_OTHERS = "• 100% of Sum Assured on Maturity divided by Payout Period, if premium paying term is 8 years";
const eight = { said: "50,000 every year till 8 year", claim: "The customer pays Rs. 50,000 every year for 8 years." };
const back = { said: "we will get 52000 something", claim: "The customer gets Rs. 52,000." };
const SOLD = `They said ${back.said} and we give ${eight.said}`;

test("what the family gets is answered from its own row, by code", async () => {
  const cover = "Sum Assured on Death ₹ 700,000.00";
  const asks = { said: "what will they get at home if papa dies", question: "How much does the family get if the insured person dies?" };
  const ask = (death: number) => run({ told: `Tell me ${asks.said}?`, paper: `${SCHEDULE}\n${cover}`, questions: [asks], picks: { [asks.question]: { death, other: 1 - death } } });
  expect((await ask(0.9)).answers[0]).toMatchObject({ outcome: "answered", quotes: [cover], line: { text: expect.stringMatching(/^If the insured person dies, the family gets ₹7,00,000\./) } });
  expect((await ask(0.2)).answers[0]).toMatchObject({ outcome: "not_found" });
});
test("a promise of fewer years is settled by code, even when a model would believe the line for other customers", async () => {
  const fooled: Line = { quotes: [FOR_OTHERS, "Annualised Premium ₹ 50,000.00"], title: "Years", text: "You pay Rs. 50,000 a year, for 8 years." };
  const { deps, chats } = setup({ claims: [eight, back], lines: [fooled, fooled], scores: { [eight.claim]: { agrees: 0.99 }, [back.claim]: { agrees: 0.99 } } });
  const { points, sums } = await compare(deps, { told: SOLD, paper: `${FOR_OTHERS}\n${SCHEDULE}`, lang: "en" });
  expect(points.map(({ said, verdict, line, quotes }) => [said, verdict, line?.text, quotes])).toEqual([
    [eight.said, "different", "You pay ₹50,000 a year for 12 years. That is ₹6,00,000 in all. You were told 8 years, so that is 4 more years and ₹2,00,000 more.", ["Annualised Premium ₹ 50,000.00", "Premium Paying Term 12 Years"]],
    [back.said, "different", "You get ₹48,250.50 a year for 12 years, not all at once. That is ₹5,79,006 in all. Bonuses are not counted.", ["Annual Survival Benefit ₹ 48,250.50", "Payout Period Last 12 years of policy term"]],
  ]);
  expect(points[0]!.say).toMatchObject({ title: "Promise 1: What you pay", text: expect.stringMatching(/^The paper says something else\. You pay ₹50,000/) });
  expect(sums).not.toBeNull();
  // No model was asked to compare it.
  expect(chats).toEqual(["questions", "claims"]);
});
test("other promises are still compared line by line beside it, and the same words show once", async () => {
  const shorter = { said: "till 8 year", claim: "The customer pays the premium for 8 years." };
  const safe = { said: "bonus is guaranteed", claim: "The bonus is guaranteed." };
  const noBonus: Line = { quotes: ["No guarantee shall be applicable to future bonus."], title: "Bonus", text: "They do not guarantee any bonus." };
  const { points } = await run({ told: `${SOLD}, ${safe.said}`, paper: `${SCHEDULE}\n${noBonus.quotes[0]}`, claims: [eight, shorter, safe], lines: [noBonus], scores: { [safe.claim]: { surprise: 0.95 } } });
  expect(points.map(({ said, verdict }) => [said, verdict])).toEqual([[eight.said, "different"], [safe.said, "different"]]);
  expect(points[1]!.line!.text).toBe("They do not guarantee any bonus.");
});
test("three facts in one breath are checked one by one, and both sides of the money are answered together", async () => {
  const said = "we will get 52000 something and we have to provide 50000 something money everyear till 8 year";
  const [kind, gets, pays] = ["The product is term insurance.", "The customer receives Rs. 52,000.", "The customer pays Rs. 50,000 every year for 8 years."];
  const income: Line = { quotes: ["This is a regular income plan."], title: "Kind of plan", text: "It is a regular income plan." };
  const setUp = { told: `term insurance, ${said}`, paper: `${SCHEDULE}\n${income.quotes[0]}`, claims: [{ said, claim: `${kind} ${gets} ${pays}` }], lines: [income] };
  const { points } = await run({ ...setUp, scores: { [kind]: { surprise: 0.9 } } });
  expect(points.map(({ line, verdict }) => [line?.title, verdict])).toEqual([["What you pay and get back", "different"], ["Kind of plan", "different"]]);
  expect(points[0]!.line!.text).toMatch(/^You pay ₹50,000 a year for 12 years\..* 4 more years and ₹2,00,000 more\. You get ₹48,250\.50 a year/);
  // What the person did not say is dropped, and the rest stays.
  const tenTimes = "The customer receives Rs. 5,20,000.";
  const mixed = { ...setUp, claims: [{ said, claim: `${kind} ${tenTimes} ${pays}` }], scores: { [kind]: { faithful: 0.1 }, [tenTimes]: { faithful: 0.1 } } };
  expect((await run(mixed)).points.map(({ line }) => line?.title)).toEqual(["What you pay"]);
});
test("a money promise in rough words is kept when code finds every number in them, whatever Prism thinks of the English", async () => {
  const doubts = { [eight.claim]: { faithful: 0.2 }, [back.claim]: { faithful: 0.41 } };
  expect((await run({ told: SOLD, paper: SCHEDULE, claims: [eight, back], scores: doubts })).points.map(({ said }) => said)).toEqual([eight.said, back.said]);
  // A number that they never said is still a changed claim.
  const changed = { ...eight, claim: "The customer pays Rs. 50,000 every year for 18 years." };
  expect((await run({ told: SOLD, paper: SCHEDULE, claims: [changed], scores: { [changed.claim]: { faithful: 0.08 } } })).points).toEqual([]);
});
test("no model is shown a line for customers with another term", async () => {
  const { deps } = setup({ claims: [anyTime], questions: [howLong], lines: [{ quotes: [] }], reply: term });
  const shown: string[] = [];
  const { chat } = deps.sarvam;
  deps.sarvam.chat = (system, user, model) => { shown.push(user); return chat(system, user, model); };
  await compare(deps, { told: `${ASKED} ${anyTime.said}`, paper: `${FOR_OTHERS}\n${SCHEDULE}`, lang: "en" });
  const papers = shown.filter((user) => user.includes("Premium Paying Term 12 Years"));
  expect(papers.length).toBeGreaterThanOrEqual(2);
  for (const user of papers) expect(user).not.toContain("is 8 years");
});

test("adds up a loan from its own lines, answers from them, and asks for its own total back", async () => {
  const LOAN = publicDocs["udaan-loan-v1"].terms;
  const ends = { said: "when does it end", question: "When does the loan end?" };
  const { deps, chats } = setup({ questions: [ends], reply: { quotes: [] }, picks: { [ends.question]: { ends: 0.9 } } });
  const { answers, sums } = await compare(deps, { told: `Tell me: ${ends.said}?`, paper: LOAN, lang: "en" });
  expect(answers[0]!.line!.text).toContain("The last instalment is 17 months after the first.");
  expect(chats).toEqual(["questions", "claims"]);
  expect(sums).toMatchObject({
    each: 5_258, times: 18, total: 94_644, when: null, loan: { got: 76_400, cost: 18_244, months: 18, first: null },
    line: { title: "What the loan costs", text: "You pay ₹5,258 every month, 18 times. You pay back ₹94,644 for the ₹76,400 that reaches you. So the loan costs you ₹18,244. Counting what is cut first, that is about 28.3% a year." },
    ask: { text: "Over all the months, how much will you pay back in total?" }, again: { text: "It is ₹5,258 a month, for 18 months. Add up all the months and tell me again." },
  });
});
test("a policy with a bonus shows it apart from the fixed sum, at the rate they were told", async () => {
  const rule = "Sum Assured on Maturity ₹ 400,000.00\nPolicy Term 24 Years\nA simple reversionary bonus is declared as a percentage of the Sum Assured on Maturity. Future rates of bonus are not guaranteed.";
  const bonus = async (told: string, paper = `${SCHEDULE}\n${rule}`) => (await run({ told, paper, questions: [howLong], reply: term })).sums!.bonus;
  expect(await bonus(ASKED)).toMatchObject({ takesRate: true, line: { title: "The bonus", text: expect.stringContaining("It is a percentage of ₹4,00,000, added every year for 24 years.") } });
  expect((await bonus(`${ASKED} They said the bonus is 4.5% a year.`))!.line.text).toMatch(/comes to about ₹4,32,000\. Then about ₹10,11,006 comes back in all\. Only ₹5,79,006 of that is fixed\./);
  expect(await bonus(ASKED, SCHEDULE)).toBeNull();
});
test("a policy that pays back more than goes in shows how much that is a year, with the lines it came from", async () => {
  const growth = async (paper: string) => (await run({ told: ASKED, paper, questions: [howLong], reply: term })).sums!.growth;
  expect(await growth(SAMPLE_PAPER)).toMatchObject({
    line: { title: "How much it grows", text: "Without bonuses, your money grows by about 0.7% a year. It also pays for the insurance. Before you agree, ask your bank what a fixed deposit pays, and compare." },
    quotes: expect.arrayContaining(["Annualised Premium: Rs. 50,000", "Guaranteed Maturity Amount: Rs. 5,40,000", "The policy matures at the end of 15 years."]),
  });
  // Less comes back than goes in, and the full sum has just said so.
  expect(await growth(`${SCHEDULE}\nPolicy Term 24 Years`)).toBeNull();
});

test("a rewrite cannot lose the question about breaking a policy", async () => {
  const said = "मेरी पॉलिसी कब तोड़ सकते हैं?";
  const question = "When does the first payment arrive?";
  const paper = SCHEDULE + "\nPolicy Term 24 Years\nSurvival Benefits are payable at the end of the policy year.";
  const { answers } = await run({ told: said, paper, questions: [{ said, question }], picks: { [question]: { start: 0.94 } } }, "hi");
  expect(answers[0]).toMatchObject({ outcome: "clarify", question: said, quotes: [] });
  expect(answers[0]?.choices).toHaveLength(2);
});

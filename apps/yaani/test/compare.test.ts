import { expect, test } from "vitest";
import { addsLimit } from "@/lib/ask";
import { compare, hearTold } from "@/lib/compare";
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
  lines?: Line[];
  /** Prism's scores for one claim, by its English sentence. */
  scores?: Record<string, Partial<Record<"faithful" | "agrees" | "surprise" | "about" | "supported", number>>>;
  again?: { title: string; text: string };
  hindi?: { title: string; text: string }[];
  down?: boolean;
  hears?: string;
  /** What Dictate makes of the recording. Without it, Dictate is down. */
  dictates?: { heard: string; clean: string };
  /** What the second model finds. Without it, that model is down. */
  second?: Line[];
}
function setup({ claims = [], lines = [], scores = {}, again, hindi, down, hears = "", dictates, second }: Setup) {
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
      const kind = system.includes("nothing but the line") ? "again" : system.startsWith("Translate") ? "translate" : system.includes("was told by") ? "claims" : "lines";
      chats.push(kind);
      return { again: again ?? {}, translate: { points: hindi }, claims: { claims }, lines: { lines: lines.map((line, id) => ({ id, ...line })) } }[kind];
    },
    async score(state: Record<string, string>, questions: Record<string, string>) {
      const mine = { faithful: 0.9, agrees: 0.1, surprise: 0.1, about: 0.9, supported: 0.9, same: 0.9, ...scores[state.claim ?? state.english ?? ""] };
      return Object.fromEntries(Object.keys(questions).map((name) => [name, mine[name as keyof typeof mine]]));
    },
  } as unknown as Sarvam;
  return { chats, reread, deps: { db: memoryStore(), sarvam, now: Date.now } satisfies Deps };
}
const run = (options: Setup, lang = "en") => compare(setup(options).deps, { told: options.told ?? TOLD, paper: PAPER, lang });

const years = { said: "50,000 a year for 5 years", claim: "The customer pays Rs. 50,000 every year for 5 years." };
const anyTime = { said: "take it out any time", claim: "The customer can take the money out at any time." };
const premium: Line = { quotes: [PREMIUM], title: "Premium", text: "You pay Rs. 50,000 every year for 10 years." };
const leave: Line = { quotes: [LEAVE], title: "Leaving early", text: "If you leave in the third year, you get 35% of what you paid." };

test("shows what was said beside the paper's own line", async () => {
  const { points } = await run({ claims: [years], lines: [premium], scores: { [years.claim]: { surprise: 0.95 } } });
  expect(points).toEqual([{ said: years.said, verdict: "different", quotes: [PREMIUM], line: expect.objectContaining({ title: "Premium", signature: expect.any(String) }) }]);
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
  expect((await run({ claims: [watch], lines: [{ quotes: [] }] })).points).toEqual([{ said: "any time", verdict: "missing", quotes: [], line: null }]);
  expect((await run({ claims: [watch], lines: [premium], scores: { [watch.claim]: { surprise: 0.9, about: 0.05 } } })).points[0]).toMatchObject({ verdict: "missing", quotes: [] });
});
test("drops words nobody said, a changed claim and a line the paper does not have", async () => {
  expect((await run({ claims: [{ said: "it doubles in a year", claim: "It doubles." }], lines: [premium] })).points).toEqual([]);
  expect((await run({ claims: [years], lines: [premium], scores: { [years.claim]: { faithful: 0.04 } } })).points).toEqual([]);
  expect((await run({ claims: [years], lines: [{ quotes: ["You pay for 7 years."] }] })).points[0]).toMatchObject({ verdict: "missing", quotes: [] });
});
test("an explanation with a new limit, or the wrong person leaving, is written again or left out", async () => {
  const scores = { [anyTime.claim]: { surprise: 0.9 } };
  for (const text of ["You get up to 35% of what you paid.", "If they surrender the policy in the third year, you get 35%."]) {
    expect((await run({ claims: [anyTime], lines: [{ ...leave, text }], scores })).points[0]).toMatchObject({ verdict: "different", line: null });
    expect((await run({ claims: [anyTime], lines: [{ ...leave, text }], scores, again: { title: "Leaving early", text: leave.text! } })).points[0]!.line?.text).toBe(leave.text);
  }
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
  expect(await run({})).toEqual({ points: [], partial: false });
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
  expect(points).toEqual([{ said: anyTime.said, verdict: "missing", quotes: [], line: null }]);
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

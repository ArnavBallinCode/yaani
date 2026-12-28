// An answer that code can't follow, as often in Hinglish: Prism says what each amount is, and code checks that.
import { expect, test, vi } from "vitest";
import type { CheckLang } from "@yaani/core";
import type { MeaningAsked, Meant } from "@yaani/core/server";
import { createSarvam, SarvamError, type Sarvam } from "@/lib/sarvam";
import { agree, answer, start, type Deps, type Input } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import type { View } from "@/lib/view";

const ORIGIN = "https://udaan-sample-finance.netlify.app";
const HINGLISH = "Mujhe 76,400 milenge, so 80,000 ke liye 3,600 rs kam padenge";
const TRUE_ROLES: Record<number, string> = { 76_400: "arrives", 80_000: "needed", 3_600: "short", 500: "each", 1_000: "total" };

interface Setup { roles?: Record<number, string>; hears?: string; english?: string; down?: boolean }
function setup({ roles = TRUE_ROLES, hears = "", english = hears, down }: Setup = {}) {
  const sarvam = {
    ...createSarvam({ fetch: async () => { throw new Error("Offline"); } }),
    transcribe: async () => ({ original: hears, english }),
    judge: vi.fn(async () => ({})),
    meanings: vi.fn(async ({ amounts, doubts }: MeaningAsked): Promise<Meant> => {
      if (down) throw new SarvamError("timeout");
      return {
        roles: Object.fromEntries(amounts.map(({ name, value }) => [name, { [roles[value] ?? "other"]: 0.95 }])),
        doubts: Object.fromEntries(Object.keys(doubts).map((name) => [name, 0.02])),
      };
    }),
  };
  const deps: Deps = { db: memoryStore(), sarvam: sarvam as unknown as Sarvam, now: () => Date.parse("2026-12-29T10:00:00Z") };
  return { deps, sarvam };
}

type Said = string | { action: "continue" } | { audio: Blob };
async function play(deps: Deps, view: View, ...said: Said[]): Promise<View> {
  for (const s of said) view = await answer(deps, view.id, { turn: view.turn, ...(typeof s === "string" ? { text: s } : s) } as Input);
  return view;
}
const next = { action: "continue" } as const;
const recording = { audio: new Blob(["sound"], { type: "audio/webm" }) };
async function atCheck1(deps: Deps, lang: CheckLang = "hi"): Promise<View> {
  const open = await start(deps, { sitekey: "demo_loan", docId: "udaan-loan-v1", lang, parent: ORIGIN });
  return play(deps, open, "80,000", next, next, next, next);
}

test("a right Hinglish answer opens the point, and Agree still waits for the next one", async () => {
  const { deps, sarvam } = setup();
  const view = await play(deps, await atCheck1(deps), HINGLISH);
  expect(view).toMatchObject({ verdict: "correct", status: "active", step: { id: "check2" } });
  await expect(agree(deps, view.id)).rejects.toMatchObject({ code: "not_passed" });
  expect(await play(deps, view, "Ek date ka 500, toh do miss kiye toh poora 1000 lagega bhai")).toMatchObject({ status: "passed" });
  // One question to Prism for each answer, as before.
  expect(sarvam.meanings).toHaveBeenCalledTimes(2);
  expect(sarvam.judge).not.toHaveBeenCalled();
});

test("an amount in the wrong place asks for just the amount, and costs no try", async () => {
  const { deps } = setup({ roles: { ...TRUE_ROLES, 76_400: "short", 3_600: "arrives" } });
  const view = await play(deps, await atCheck1(deps), HINGLISH);
  expect(view).toMatchObject({ verdict: "unclear", step: { id: "check1" } });
  expect(view.points.find(({ id }) => id === "check1")).toMatchObject({ status: "open" });
});

test("when Prism can't be reached the answer is asked for again, never passed", async () => {
  const { deps } = setup({ down: true });
  const view = await play(deps, await atCheck1(deps), HINGLISH);
  expect(view).toMatchObject({ verdict: "unclear", step: { id: "check1" } });
  expect(view.prompt?.text).toContain("कितने रुपये कम पड़ेंगे");
  expect(await play(deps, view, "3600 kam padenge")).toMatchObject({ verdict: "correct", step: { id: "check2" } });
});

test("in speech, a second hearing with other amounts keeps it closed", async () => {
  const right = setup({ hears: HINGLISH, english: "I will get 76,400, so I will be 3,600 rupees short for 80,000" });
  expect(await play(right.deps, await atCheck1(right.deps), recording)).toMatchObject({ verdict: "correct" });
  const other = setup({ hears: HINGLISH, english: "I will get 74,600, so I will be 3,600 rupees short for 80,000" });
  expect(await play(other.deps, await atCheck1(other.deps), recording)).toMatchObject({ verdict: "unclear", step: { id: "check1" } });
});

test("past the day's cap Prism isn't asked", async () => {
  vi.stubEnv("YAANI_DAILY_CALLS", "0");
  try {
    const { deps, sarvam } = setup();
    expect(await play(deps, await atCheck1(deps), HINGLISH)).toMatchObject({ verdict: "unclear" });
    expect(sarvam.meanings).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllEnvs();
  }
});

test("the eight newer languages keep their own way of reading an answer", async () => {
  const { deps, sarvam } = setup();
  const english = "76,400 comes in my hand, so for the 80,000 it is 3,600 that I must see about";
  const more = { ...sarvam, chat: async () => ({ english }), score: async () => ({ faithful: 0.99 }) };
  const bengali = { ...deps, sarvam: more as unknown as Sarvam };
  await play(bengali, await atCheck1(bengali, "bn"), "আমি ৭৬,৪০০ টাকা হাতে পাব, তাই ৮০,০০০ টাকার জন্য ৩,৬০০ টাকা দেখতে হবে");
  expect(sarvam.meanings).not.toHaveBeenCalled();
});

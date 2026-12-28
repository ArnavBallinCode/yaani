import { publicDocs } from "@yaani/core";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { ASKS, asksIn, SAMPLE_LINES, SAMPLE_SMALL } from "@/lib/practice-call";
import { allow } from "@/lib/limits";
import { readOffer } from "@/lib/own-offer";
import { canStartCall, claimCall, isCallOpen, signedCall } from "@/lib/practice-service";
import { practiceCallText } from "@/lib/practice-call-text";
import { practiceFor } from "@/lib/practices";
import { memoryStore } from "@/lib/store";

const NOW = Date.UTC(2026, 11, 26, 12);
const DAY = 86_400_000;

beforeEach(() => {
  vi.stubEnv("SARVAM_API_KEY", "test-key");
  vi.stubEnv("SARVAM_VOICE_API_KEY", "");
  vi.stubEnv("SARVAM_ORG_ID", "org");
  vi.stubEnv("SARVAM_WORKSPACE_ID", "space");
  vi.stubEnv("SARVAM_APP_ID", "app");
  vi.stubEnv("YAANI_PRACTICE_CALLS_A_DAY", "");
  vi.stubEnv("YAANI_PRACTICE_CALLS_TOTAL", "");
});
afterEach(() => vi.unstubAllEnvs());

test("every line it shows is in the sample agreement, word for word", () => {
  for (const id of ASKS) expect(publicDocs["udaan-loan-v1"].terms).toContain(SAMPLE_LINES[id]);
});

test("the small figures the agent gives freely are the agreement's own", () => {
  expect(readOffer(publicDocs["udaan-loan-v1"].terms)).toMatchObject({ borrowed: SAMPLE_SMALL.size, instalment: SAMPLE_SMALL.instalment, months: SAMPLE_SMALL.months });
});

test.each([
  ["Is there any processing fee?", ["fee"]],
  ["Will you deduct anything?", ["fee"]],
  ["How much will reach my bank account?", ["received"]],
  ["What do I get in hand?", ["received"]],
  ["How much do I pay back in total?", ["total"]],
  ["Is any fee cut, and how much will I receive?", ["fee", "received"]],
  ["कोई फ़ीस कटेगी क्या?", ["fee"]],
  ["मेरे खाते में कितने पैसे आएँगे?", ["received"]],
  ["कुल कितना चुकाना होगा?", ["total"]],
  ["kitna paisa milega?", ["received"]],
  ["यात काही फी आहे का?", ["fee"]],
  ["माझ्या खात्यात किती पैसे येतील?", ["received"]],
  ["एकूण किती पैसे फेडावे लागतील?", ["total"]],
])("hears the question in: %s", (line, expected) => expect(asksIn(line)).toEqual(expected));

test.each(["Yes, I understood.", "Okay, go ahead.", "हाँ, समझ गया।", "काफी अच्छा है।", "What is the late payment fee?", "हो, चालेल.", ""])(
  "does not count: %s", (line) => expect(asksIn(line)).toEqual([]));

test("the typed lender gives a figure only when asked for it", () => {
  for (const lang of ["en", "hi", "mr"] as const) {
    const t = practiceCallText[lang];
    expect(t.greeting).not.toContain("3,600");
    for (const push of t.pushes) expect(push).not.toMatch(/3,600|76,400|94,644/);
    const { reply } = practiceFor(lang, { kind: "sample" });
    expect(reply("Hmm.", [])).toBe(t.pushes[0]);
    expect(reply("fee?", [])).toContain("₹3,600");
    expect(reply("How much will I receive?", [])).toContain("₹76,400");
    expect(reply("How much do I repay in total?", [])).toContain("₹94,644");
  }
});

test("allows five calls in all, then stops, even on another day", async () => {
  const db = memoryStore();
  const calls = [];
  for (let i = 0; i < 6; i++) calls.push(await claimCall(db, NOW + i * DAY));
  expect(calls).toEqual([true, true, true, true, true, false]);
});

test("with more calls allowed in all, still allows only five a day", async () => {
  vi.stubEnv("YAANI_PRACTICE_CALLS_TOTAL", "6");
  const db = memoryStore();
  const first = [];
  for (let i = 0; i < 6; i++) first.push(await claimCall(db, NOW));
  expect(first).toEqual([true, true, true, true, true, false]);
  expect(await claimCall(db, NOW + DAY)).toBe(true);
  expect(await claimCall(db, NOW + DAY)).toBe(false);
  expect(await claimCall(db, NOW + 9 * DAY)).toBe(false);
});

test("calls made at the same moment can't pass the limit", async () => {
  const db = memoryStore();
  const all = await Promise.all(Array.from({ length: 30 }, () => claimCall(db, NOW)));
  expect(all.filter(Boolean).length).toBeLessThanOrEqual(5);
});

test("a counter that can't be saved means no call", async () => {
  expect(await claimCall({ ...memoryStore(), put: async () => false }, NOW)).toBe(false);
});

test("is closed when switched off, or when a setting is missing or not a number", () => {
  expect(isCallOpen()).toBe(true);
  vi.stubEnv("YAANI_PRACTICE_CALLS_A_DAY", "0");
  expect(isCallOpen()).toBe(false);
  vi.stubEnv("YAANI_PRACTICE_CALLS_A_DAY", "lots");
  expect(isCallOpen()).toBe(false);
  vi.stubEnv("YAANI_PRACTICE_CALLS_A_DAY", "");
  vi.stubEnv("SARVAM_APP_ID", "");
  expect(isCallOpen()).toBe(false);
});

test("the key goes to Sarvam only, and the browser gets just the address", async () => {
  const get = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ url: "wss://apps.sarvam.ai/x?t=1", reference_id: "r", extra: "test-key" }));
  const reply = await signedCall({ db: memoryStore(), now: () => NOW }, get as unknown as typeof fetch);
  expect(reply).toEqual({ url: "wss://apps.sarvam.ai/x?t=1", reference_id: "r" });
  expect(get.mock.calls[0]![0]).toBe("https://apps.sarvam.ai/api/app-runtime/orgs/org/workspaces/space/apps/app/url?interaction_type=call");
  expect(new Headers(get.mock.calls[0]![1].headers).get("X-API-Key")).toBe("test-key");
});

test("the agent uses its own workspace key even when a general backup is configured", async () => {
  vi.stubEnv("SARVAM_VOICE_API_KEY", "workspace-key");
  vi.stubEnv("SARVAM_API_KEY_SECONDARY", "backup");
  const get = vi.fn(async (_url: string, _init: RequestInit) => new Response(null, { status: 402 }));
  await expect(signedCall({ db: memoryStore(), now: () => NOW }, get as unknown as typeof fetch)).rejects.toMatchObject({ code: "voice_unavailable" });
  expect(get).toHaveBeenCalledTimes(1);
  expect(new Headers(get.mock.calls[0]![1].headers).get("X-API-Key")).toBe("workspace-key");
});

test("a refusal or an odd address from Sarvam is an error, never tried again", async () => {
  for (const answer of [new Response("no", { status: 403 }), Response.json({ url: "https://evil.test", reference_id: "r" }), Response.json({})]) {
    const get = vi.fn(async () => answer);
    await expect(signedCall({ db: memoryStore(), now: () => NOW }, get as unknown as typeof fetch)).rejects.toMatchObject({ code: "voice_unavailable" });
    expect(get).toHaveBeenCalledTimes(1);
  }
});

test("checking availability spends nothing and reflects daily and lifetime limits", async () => {
  vi.stubEnv("YAANI_PRACTICE_CALLS_A_DAY", "1");
  vi.stubEnv("YAANI_PRACTICE_CALLS_TOTAL", "2");
  const db = memoryStore();
  const put = vi.spyOn(db, "put");
  expect(await canStartCall(db, NOW, "one")).toBe(true);
  expect(put).not.toHaveBeenCalled();
  expect(await claimCall(db, NOW)).toBe(true);
  expect(await canStartCall(db, NOW, "two")).toBe(false);
  expect(await canStartCall(db, NOW + DAY, "one")).toBe(true);
  expect(await claimCall(db, NOW + DAY)).toBe(true);
  expect(await canStartCall(db, NOW + 2 * DAY, "two")).toBe(false);
});

test("availability respects the same visitor and hour as call admission", async () => {
  const db = memoryStore();
  await allow(db, "practice", "one", NOW);
  expect(await canStartCall(db, NOW, "one")).toBe(true);
  await allow(db, "practice", "one", NOW);
  expect(await canStartCall(db, NOW, "one")).toBe(false);
  expect(await canStartCall(db, NOW, "two")).toBe(true);
  expect(await canStartCall(db, NOW + 3_600_000, "one")).toBe(true);
  vi.stubEnv("SARVAM_APP_ID", "");
  expect(await canStartCall(db, NOW, "two")).toBe(false);
});

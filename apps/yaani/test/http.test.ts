import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { handle } from "@/lib/http";

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("SARVAM_API_KEY", "primary");
  vi.stubGlobal("fetch", async () => new Response("{}", { status: 429 }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** The kind of visit, and the longest it waits. A paper being read is worth waiting for. Somebody who has just answered, or who is practising, can carry on without Sarvam. */
test.each([["summaries", 15_000], ["answers", 3_000], ["practiceLines", 1_600]] as const)("when Sarvam stays busy, a visit counted under %s waits %i ms", async (kind, longest) => {
  const began = Date.now();
  let ended = 0;
  const done = handle(new Request("https://yaani.example/", { method: "POST" }), kind, async ({ sarvam }) => {
    await sarvam.chat("system", "user").catch(() => null);
    ended = Date.now();
    return { ok: true };
  });
  await vi.runAllTimersAsync();
  expect((await done).status).toBe(200);
  expect(ended - began).toBe(longest);
});

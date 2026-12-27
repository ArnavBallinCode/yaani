import { afterEach, expect, test, vi } from "vitest";
import type { Sarvam } from "@/lib/sarvam";
import type { Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { withinSummaries } from "@/lib/summary-budget";

const AT = Date.parse("2026-12-27T10:00:00Z");
const KEY = "spend/2026-12-27/summaries";

function setup() {
  const sarvam = { score: async () => ({ fits: 0.9 }), chat: async () => ({}) } as unknown as Sarvam;
  const deps: Deps = { db: memoryStore(), sarvam, now: () => AT };
  return { deps, count: async () => (await deps.db.get<number>(KEY))?.value ?? 0 };
}
afterEach(() => { vi.unstubAllEnvs(); });

test("holds the most a job could need while it runs, then keeps only the calls it made", async () => {
  const { deps, count } = setup();
  const reply = await withinSummaries(deps, 50, async (sarvam) => {
    expect(await count()).toBe(50);
    await sarvam.chat("", "");
    return sarvam.score({}, { fits: "Does it?" });
  });
  expect(reply).toEqual({ fits: 0.9 });
  expect(await count()).toBe(2);
});
test("a job that does not fit in the day is refused, and leaves room for a smaller one", async () => {
  vi.stubEnv("YAANI_DAILY_SUMMARY_CALLS", "60");
  const { deps, count } = setup();
  await deps.db.put(KEY, 30, null);
  await expect(withinSummaries(deps, 50, async () => "never")).rejects.toEqual(expect.objectContaining({ code: "summary_paused" }));
  expect(await count()).toBe(30);
  expect(await withinSummaries(deps, 5, async () => "yes")).toBe("yes");
});
test("jobs at the same time cannot pass the cap together", async () => {
  vi.stubEnv("YAANI_DAILY_SUMMARY_CALLS", "60");
  const { deps } = setup();
  await withinSummaries(deps, 50, async () => {
    await expect(withinSummaries(deps, 50, async () => "never")).rejects.toEqual(expect.objectContaining({ code: "summary_paused" }));
  });
});
test("a job that fails says so, and does not use up the day", async () => {
  const { deps, count } = setup();
  await expect(withinSummaries(deps, 50, async (sarvam) => {
    await sarvam.chat("", "");
    throw new Error("Sarvam is down");
  })).rejects.toThrow("Sarvam is down");
  expect(await count()).toBe(1);
});

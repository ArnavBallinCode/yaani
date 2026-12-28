import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { POST } from "@/app/api/v1/practice/read/route";
import { LIMITS, spendOnPractice } from "@/lib/limits";
import { MAX_LINE } from "@/lib/practice-call";
import { oddsFor, readingOf, readLine, type OfferKind } from "@/lib/practice-read";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import type { Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";

const NOW = Date.UTC(2026, 11, 29, 12);

type Weighed = Awaited<ReturnType<Sarvam["weigh"]>>;
/** A made-up Prism that gives these odds, or fails, and keeps what it was sent. */
function fake(says: Partial<Weighed> | Error = {}) {
  const sent: Parameters<Sarvam["weigh"]>[] = [];
  const weigh = async (...given: Parameters<Sarvam["weigh"]>) => {
    sent.push(given);
    if (says instanceof Error) throw says;
    return { options: {}, doubts: {}, ...says };
  };
  const deps = { db: memoryStore(), now: () => NOW, sarvam: { weigh } as unknown as Sarvam } satisfies Deps;
  return { sent, deps };
}

describe("what Prism is asked", () => {
  const COSTS: Record<OfferKind, string[]> = {
    sample: ["fee", "received", "total"], own: ["fee", "received", "total"], loan_app: ["fee", "received", "total"],
    gold: ["total", "missed", "returned"], phone: ["fee", "total", "price"], insurance: ["premium", "choice", "received"],
  };

  test.each(Object.entries(COSTS) as [OfferKind, string[]][])("%s: about each of its own hidden costs, and no other", async (kind, costs) => {
    const { sent, deps } = fake();
    await oddsFor(deps.sarvam, kind, "kitna katega?");
    const [[state, { options }, doubts]] = sent as [Parameters<Sarvam["weigh"]>];
    expect(Object.keys(doubts).toSorted()).toEqual(costs.toSorted());
    for (const cost of ["fee", "received", "total", "missed", "returned", "price", "premium", "choice"]) expect(cost in options, cost).toBe(costs.includes(cost));
    expect(state["the customer says"]).toBe("kitna katega?");
  });

  test("everything in one request, and nothing from anyone's own paper", async () => {
    const { sent, deps } = fake();
    await readLine(deps, { offer: "own", line: "any fee?", paper: "Loan for A. Sharma, Rs 52,317" });
    expect(sent).toHaveLength(1);
    expect(JSON.stringify(sent)).not.toMatch(/Sharma|52,317/);
    expect(sent[0]![0]).toEqual({ "the agent sells": "a loan", "the customer says": "any fee?" });
  });
});

describe("what its odds mean", () => {
  test.each([
    ["sure, and a part of what the line does", 0.9, 0.6, "yes"],
    ["sure, but the line is about something else", 0.9, 0.05, "close"],
    ["not sure enough", 0.6, 0.6, "close"],
    ["in between, so our word lists decide", 0.4, 0.3, undefined],
    ["sure that it wasn't asked", 0.05, 0.01, "no"],
  ] as const)("%s", (_what, asks, does, verdict) => {
    expect(readingOf({ asks: { fee: asks }, does: { fee: does } }).asks.fee).toBe(verdict);
  });

  test("a line does one thing, or nothing that stands out", () => {
    expect(readingOf({ asks: {}, does: { family: 0.8, no: 0.1 } }).does).toBe("family");
    expect(readingOf({ asks: {}, does: { family: 0.4, no: 0.35 } }).does).toBeNull();
  });

  test("an answer with nothing in it is no verdict at all, so nothing counts as asked or as not asked", () => {
    expect(readingOf({ asks: {}, does: {} })).toEqual({ asks: {}, does: null });
  });
});

describe("reading a line", () => {
  test("gives the verdicts, never the odds or a word", async () => {
    const { deps } = fake({ doubts: { fee: 0.95, received: 0.1, total: 0.02 }, options: { fee: 0.9, no: 0.1 } });
    expect(await readLine(deps, { offer: "sample", line: "Kuch katega kya?" })).toEqual({ asks: { fee: "yes", received: "no", total: "no" }, does: "fee" });
  });

  test.each([
    ["an offer that isn't ours", { offer: "house", line: "Any fee?" }],
    ["an offer from an object's own names", { offer: "constructor", line: "Any fee?" }],
    ["no line", { offer: "sample" }],
    ["an empty line", { offer: "sample", line: "   " }],
    ["something that isn't text", { offer: "sample", line: ["Any fee?"] }],
    ["a line that nobody could type here", { offer: "sample", line: "a".repeat(MAX_LINE + 1) }],
  ])("refuses %s before anything is sent", async (_what, body) => {
    const { sent, deps } = fake();
    await expect(readLine(deps, body)).rejects.toMatchObject({ code: "bad_request", status: 400 });
    expect(sent).toHaveLength(0);
  });

  test("stops at the day's cap without calling Sarvam, and starts again the next day", async () => {
    vi.stubEnv("YAANI_DAILY_PRACTICE_LINES", "2");
    const { sent, deps } = fake();
    const line = { offer: "sample", line: "Any fee?" };
    await readLine(deps, line);
    await readLine(deps, line);
    await expect(readLine(deps, line)).rejects.toMatchObject({ code: "summary_paused", status: 503 });
    expect(sent).toHaveLength(2);
    expect(await spendOnPractice(deps.db, NOW + 86_400_000)).toBe(true);
    vi.unstubAllEnvs();
  });

  test("a failed call is only a code, and the log never holds what was typed", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { deps } = fake(new SarvamError("no_credits", 402));
    await expect(readLine(deps, { offer: "gold", line: "my secret line" })).rejects.toMatchObject({ code: "summary_unavailable", status: 503 });
    expect(log).toHaveBeenCalled();
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret");
    log.mockRestore();
  });
});

describe("the route", () => {
  const post = (body: unknown, headers: Record<string, string> = { "sec-fetch-site": "same-origin" }) =>
    POST(new Request("https://yaani.test/api/v1/practice/read", { method: "POST", headers: { "x-nf-client-connection-ip": crypto.randomUUID(), ...headers }, body: JSON.stringify(body) }));
  const prism = vi.fn<typeof fetch>();

  beforeEach(() => {
    vi.stubEnv("SARVAM_API_KEY", "test-key");
    vi.stubGlobal("fetch", prism);
    prism.mockImplementation(async () => Response.json({ answers: { which: { probabilities: { fee: 0.9 } }, fee: { noul: 0.97 }, received: { noul: 0.03 }, total: { noul: 0.4 } } }));
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    prism.mockReset();
  });

  test("answers our own page", async () => {
    const response = await post({ offer: "sample", line: "Kuch katega kya?" });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ asks: { fee: "yes", received: "no" }, does: "fee" });
    expect(prism).toHaveBeenCalledTimes(1);
  });

  test.each([["another website", { "sec-fetch-site": "cross-site" }], ["a program", {}]])("refuses %s without calling Sarvam", async (_who, headers: Record<string, string>) => {
    const response = await post({ offer: "sample", line: "Any fee?" }, headers);
    expect([response.status, await response.json()]).toEqual([403, { error: "not_allowed" }]);
    expect(prism).not.toHaveBeenCalled();
  });

  test("lets one visitor practise for a long time, but not without end", async () => {
    const headers = { "sec-fetch-site": "same-origin", "x-nf-client-connection-ip": "203.0.113.7" };
    for (let i = 0; i < LIMITS.practiceLines; i++) expect((await post({ offer: "own", line: "Any fee?" }, headers)).status).toBe(200);
    expect((await post({ offer: "own", line: "Any fee?" }, headers)).status).toBe(429);
  });
});

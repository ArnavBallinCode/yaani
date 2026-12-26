import { describe, expect, test } from "vitest";
import { sampleDoc } from "@/lib/docs";
import { newSession, type Session } from "@/lib/engine";
import { RESULTS_STEP as STEP } from "@/lib/portal-view";
import { countResult, dropResults, resultsFor } from "@/lib/results";
import { memoryStore, type Store } from "@/lib/store";

const doc = sampleDoc("udaan-loan-v1");
type Point = Session["counts"][string];
const point = (extra: Partial<Point>): Point => ({ misses: 0, soft: 0, offerHelp: false, status: "passed", ...extra });
const AT_ONCE = point({});

const finished = (extra: Partial<Session> = {}): Session => ({
  ...newSession(doc, { id: "s", receiptId: "r", siteKey: "demo_loan", docId: "udaan-loan-v1", lang: "hi", amountsOnly: false, now: 0 }),
  status: "passed", guess: 80_000, counts: { check1: AT_ONCE, check2: AT_ONCE }, completedAt: 1, ...extra,
});
async function count(db: Store, ...sessions: Session[]) {
  for (const session of sessions) await countResult(db, doc, session);
}
const shown = (db: Store) => resultsFor(db, "demo_loan", "udaan-loan-v1");
const times = (n: number, session: Session) => Array.from({ length: n }, () => session);

describe("counting how checks end", () => {
  test("counts the first guess, the end, and how each question went", async () => {
    const db = memoryStore();
    const lost = finished({ status: "needs_help", counts: { check1: point({ misses: 1 }), check2: point({ misses: 2, status: "needs_help" }) } });
    await count(db, ...times(6, finished()), finished({ guess: 76_400 }), finished({ counts: { check1: point({ soft: 1 }), check2: AT_ONCE } }), lost, lost);
    expect(await shown(db)).toEqual({
      finished: 10, guessed: 1, understood: 8,
      questions: { check1: { first: 7, later: 3, person: 0 }, check2: { first: 8, later: 0, person: 2 } },
    });
  });

  test("a question that nobody reached has no count", async () => {
    const db = memoryStore();
    await count(db, ...times(STEP, finished({ status: "needs_help", counts: { check1: point({ soft: 6, status: "needs_help" }) } })));
    expect((await shown(db))!.questions).toEqual({ check1: { first: 0, later: 0, person: STEP } });
  });

  test("shows the counts only in groups, so that one person's result can't be read from them", async () => {
    const db = memoryStore();
    await count(db, ...times(STEP - 1, finished()));
    expect(await shown(db)).toBeNull();
    await count(db, finished());
    expect((await shown(db))!.finished).toBe(STEP);
    await count(db, finished({ status: "needs_help", counts: { check1: point({ misses: 2, status: "needs_help" }) } }));
    expect(await shown(db)).toMatchObject({ finished: STEP, understood: STEP });
  });

  test("holds numbers only", async () => {
    const saved: unknown[] = [];
    const db = memoryStore();
    await count({ ...db, put: (key, value, version) => (saved.push([key, value]), db.put(key, value, version)) }, finished());
    expect(JSON.stringify(saved)).not.toMatch(/80000|"hi"|"s"|"r"/);
  });

  test("two checks that finish together are both counted", async () => {
    const db = memoryStore();
    await Promise.all(times(3, finished()).map((session) => countResult(db, doc, session)));
    await count(db, finished(), finished());
    expect((await shown(db))!.finished).toBe(STEP);
  });

  test("a check that isn't on the website any more isn't counted", async () => {
    const db = memoryStore();
    await count(db, ...times(STEP, finished({ siteKey: "yk_aaaaaaaaaaaaaaaaaaaaaaaa" })), ...times(STEP, finished({ docId: "dumroo-gym-v1" })));
    expect(await shown(db)).toBeNull();
    expect(await resultsFor(db, "yk_aaaaaaaaaaaaaaaaaaaaaaaa", "udaan-loan-v1")).toBeNull();
  });

  test("deleting removes the counts", async () => {
    const db = memoryStore();
    await count(db, ...times(STEP, finished()));
    await dropResults(db, "demo_loan");
    expect(await shown(db)).toBeNull();
  });

  test("a store that fails doesn't stop the person", async () => {
    const broken: Store = { get: async () => { throw new Error("down"); }, put: async () => { throw new Error("down"); }, delete: async () => {} };
    await expect(countResult(broken, doc, finished())).resolves.toBeUndefined();
  });
});

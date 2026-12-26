// How the checks on one website end: how many people knew the amount before Yaani explained it, and how many
// got every question right afterwards. Only numbers are kept. Nobody's words, language, address or receipt is in here.
import type { CheckDoc } from "@yaani/core/server";
import { isRightGuess, type Session } from "./engine";
import { RESULTS_STEP } from "./portal-view";
import { siteFor } from "./sites";
import { update, type Store } from "./store";

/** Answered at the first try, after another try, or handed to a person. */
export type Went = "first" | "later" | "person";

export interface Results {
  /** Checks that reached an end. Someone who closes the page isn't counted. */
  readonly finished: number;
  /** Knew the amount before the explanation. Only the samples ask for a guess. */
  readonly guessed: number;
  /** Answered every question in their own words. */
  readonly understood: number;
  readonly questions: Readonly<Record<string, Readonly<Record<Went, number>>>>;
}

interface Saved {
  readonly docId: string;
  readonly now: Results;
  /** What may be shown. It moves on once in `RESULTS_STEP` checks. */
  readonly shown: Results | null;
}

const NONE: Results = { finished: 0, guessed: 0, understood: 0, questions: {} };
const pathOf = (siteKey: string) => `results/${siteKey}`;

const went = ({ misses, soft, status }: Session["counts"][string]): Went => (status !== "passed" ? "person" : misses + soft === 0 ? "first" : "later");

function add(results: Results, doc: CheckDoc, session: Session): Results {
  const questions = Object.entries(session.counts).map(([id, count]) => {
    const before = results.questions[id] ?? { first: 0, later: 0, person: 0 };
    const how = went(count);
    return [id, { ...before, [how]: before[how] + 1 }] as const;
  });
  return {
    finished: results.finished + 1,
    guessed: results.guessed + Number(session.guess !== null && isRightGuess(doc, session)),
    understood: results.understood + Number(session.status === "passed"),
    questions: { ...results.questions, ...Object.fromEntries(questions) },
  };
}

/** Counts one finished check. A count that can't be saved is lost, because the person's own result matters more. */
export async function countResult(db: Store, doc: CheckDoc, session: Session): Promise<void> {
  const { siteKey, docId } = session;
  try {
    // Someone may finish after the business deleted the document or published new questions.
    if ((await siteFor(db, siteKey))?.docId !== docId) return;
    const saved = await update<Saved>(db, pathOf(siteKey), { docId, now: NONE, shown: null }, (before) => {
      const isSame = before.docId === docId;
      const now = add(isSame ? before.now : NONE, doc, session);
      return { docId, now, shown: now.finished % RESULTS_STEP === 0 ? now : isSame ? before.shown : null };
    });
    if (!saved) console.error("A finished check was not counted: too many at once");
  } catch (error) {
    console.error("A finished check was not counted:", error instanceof Error ? error.message : "unknown error");
  }
}

export async function resultsFor(db: Store, siteKey: string, docId: string): Promise<Results | null> {
  const saved = (await db.get<Saved>(pathOf(siteKey)))?.value;
  return saved?.docId === docId ? saved.shown : null;
}

export const dropResults = (db: Store, siteKey: string) => db.delete(pathOf(siteKey));

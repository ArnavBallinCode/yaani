// What the routes call. Each function takes its store, Sarvam client and clock, so tests can supply them.
import { LANGS, type DocId, type Lang } from "@yaani/core";
import { newSession, respond, viewOf, type Answer, type Session } from "./engine";
import { spend } from "./limits";
import { SarvamError, type Sarvam } from "./sarvam";
import { siteFor } from "./sites";
import type { Store } from "./store";
import { canAgree, docHash, mint, newId, revoke } from "./tokens";
import type { ErrorCode, View } from "./view";

export class ServiceError extends Error {
  constructor(readonly code: ErrorCode, readonly status: number, readonly view?: View) {
    super(code);
  }
}

export interface Deps {
  readonly db: Store;
  readonly sarvam: Sarvam;
  readonly now: () => number;
}

export interface Receipt {
  readonly docId: DocId;
  readonly docHash: string;
  readonly lang: Lang;
  readonly guess: number | null;
  readonly status: "passed" | "needs_help";
  readonly points: readonly { readonly id: string; readonly misses: number; readonly status: string }[];
  readonly completedAt: number;
}

const SESSION_LIFE_MS = 2 * 60 * 60_000;
const ID = /^[\w-]{32}$/;
export const MAX_AUDIO_BYTES = 2_000_000;
export const MAX_TEXT = 1_000;

export async function start({ db, now }: Deps, input: Record<string, unknown>): Promise<View> {
  const site = siteFor(input.sitekey);
  if (!site || site.docId !== input.docId || !LANGS.includes(input.lang as Lang)) throw new ServiceError("bad_request", 400);
  // The browser already refuses to frame the widget elsewhere. This catches a copied widget address.
  if (typeof input.parent !== "string" || !site.origins.includes(input.parent)) throw new ServiceError("not_allowed", 403);
  const session = newSession({
    id: newId(), receiptId: newId(), siteKey: input.sitekey as string, docId: site.docId, lang: input.lang as Lang, amountsOnly: false, now: now(),
  });
  await db.put(`sessions/${session.id}`, session, null);
  return viewOf(session);
}

async function load({ db, now }: Deps, id: string) {
  const entry = ID.test(id) ? await db.get<Session>(`sessions/${id}`) : null;
  if (!entry || now() - entry.value.createdAt > SESSION_LIFE_MS) throw new ServiceError("not_found", 404);
  return entry;
}

export type Input =
  | { readonly turn: number; readonly text: string }
  | { readonly turn: number; readonly audio: Blob }
  | { readonly turn: number; readonly action: "continue" | "yes" | "no" };

export async function answer(deps: Deps, id: string, input: Input): Promise<View> {
  const { db, sarvam, now } = deps;
  const { value: session, version } = await load(deps, id);
  if (input.turn !== session.turn) throw new ServiceError("old_turn", 409, viewOf(session));

  let reply: Answer;
  let heard: string | null = null;
  let callsAllowed = true;
  if ("action" in input) reply = input.action === "continue" ? { type: "continue" } : { type: "confirm", yes: input.action === "yes" };
  else if ("text" in input) {
    if (input.text.length > MAX_TEXT) throw new ServiceError("bad_request", 400);
    callsAllowed = await spend(db, 1, now());
    heard = input.text.trim();
    // Typed answers are graded as typed. A machine translation can change "will be short" into "a little less".
    reply = { type: "said", original: heard, english: null, spoken: false };
  } else {
    if (input.audio.size === 0 || input.audio.size > MAX_AUDIO_BYTES) throw new ServiceError("bad_request", 400);
    if (!(await spend(db, 3, now()))) throw new ServiceError("voice_paused", 503);
    try {
      const { original, english } = await sarvam.transcribe(input.audio, session.lang);
      heard = original;
      reply = { type: "said", original, english: session.lang === "en" ? null : english, spoken: true };
    } catch (error) {
      if (error instanceof SarvamError) {
        console.error(error.message);
        throw new ServiceError("voice_unavailable", 503);
      }
      throw error;
    }
  }

  const next = await respond(session, reply, sarvam, callsAllowed, now());
  if (next === "bad_request") throw new ServiceError("bad_request", 400);
  // Only one answer per turn is saved, so answers sent together cannot buy extra tries.
  if (!(await db.put(`sessions/${id}`, next, version))) throw new ServiceError("old_turn", 409, viewOf((await load(deps, id)).value));
  if (next.status !== "active") await saveReceipt(db, next);
  return viewOf(next, heard);
}

async function saveReceipt(db: Store, session: Session) {
  const receipt: Receipt = {
    docId: session.docId, docHash: docHash(session.docId), lang: session.lang, guess: session.guess,
    status: session.status as Receipt["status"], completedAt: session.completedAt!,
    points: Object.entries(session.counts).map(([point, { misses, status }]) => ({ id: point, misses, status })),
  };
  await db.put(`receipts/${session.receiptId}`, receipt, null);
}

/** The person pressed Agree. Makes a token for the site, replacing any earlier one. */
export async function agree(deps: Deps, id: string): Promise<{ token: string }> {
  const { db, now } = deps;
  const { value: session, version } = await load(deps, id);
  if (!canAgree(session, now())) throw new ServiceError("not_passed", 403);
  const { token, tokenHash } = await mint(db, session, now());
  if (!(await db.put(`sessions/${id}`, { ...session, tokenHash }, version))) {
    await revoke(db, tokenHash);
    throw new ServiceError("old_turn", 409);
  }
  if (session.tokenHash) await revoke(db, session.tokenHash);
  return { token };
}

export async function receiptIdFor(deps: Deps, id: string): Promise<string> {
  const { value } = await load(deps, id);
  if (value.status === "active") throw new ServiceError("not_passed", 403);
  return value.receiptId;
}

export const readReceipt = async (db: Store, receiptId: string) => (ID.test(receiptId) ? ((await db.get<Receipt>(`receipts/${receiptId}`))?.value ?? null) : null);
export const deleteReceipt = async (db: Store, receiptId: string) => {
  if (ID.test(receiptId)) await db.delete(`receipts/${receiptId}`);
};

/** A recording may be played only once the session has reached its line. */
export async function clipAllowed(deps: Deps, id: string, clip: string): Promise<Lang | null> {
  const { value } = await load(deps, id);
  return value.said.includes(clip) ? value.lang : null;
}

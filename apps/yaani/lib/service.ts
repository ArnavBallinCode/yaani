// What the routes call. Each function takes its store, Sarvam client and clock, so tests can supply them.
import type { CheckLang, DocId, MoreCheckLang } from "@yaani/core";
import type { CheckDoc } from "@yaani/core/server";
import { docFor, isSample } from "./docs";
import { isRecorded, newSession, respond, stepOf, toSave, viewOf, type Answer, type Session } from "./engine";
import { inEnglish, inFigures, readAlone } from "./in-english";
import { spend, spendOnPortal } from "./limits";
import { isMoreCheck, langsOf, linesFor } from "./lines";
import { wavHasNoSpeech } from "./no-speech";
import { countResult } from "./results";
import { SarvamError, type Sarvam } from "./sarvam";
import { siteFor } from "./sites";
import type { Store } from "./store";
import type { SpokenLang } from "./summary-view";
import { canAgree, hash, mint, newId, revoke, termsHash } from "./tokens";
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
  readonly lang: CheckLang;
  readonly guess: number | null;
  readonly status: "passed" | "needs_help";
  readonly points: readonly { readonly id: string; readonly misses: number; readonly status: string }[];
  readonly completedAt: number;
}

const SESSION_LIFE_MS = 2 * 60 * 60_000;
const ID = /^[\w-]{32}$/;
export const MAX_AUDIO_BYTES = 2_000_000;
export const MAX_TEXT = 1_000;
/** Sarvam calls that an answer can take: to put a newer language into English, in up to two tries, and check it, and to judge what it means. */
const PUT_INTO_ENGLISH = 3;
const JUDGE = 1;
/** The person's own words, and the English of the same recording. */
const HEAR = 2;

export async function start({ db, now }: Deps, input: Record<string, unknown>): Promise<View & Pick<Session, "sampleTest">> {
  const site = await siteFor(db, input.sitekey);
  if (!site || site.docId !== input.docId || !langsOf(site.docId).includes(input.lang as CheckLang)) throw new ServiceError("bad_request", 400);
  // The browser already refuses to frame the widget elsewhere. This catches a copied widget address.
  if (typeof input.parent !== "string" || !site.origins.includes(input.parent)) throw new ServiceError("not_allowed", 403);
  const doc = await docFor(db, site.docId);
  if (!doc) throw new ServiceError("not_found", 404);
  const session = newSession(doc, {
    id: newId(), receiptId: newId(), siteKey: input.sitekey as string, docId: site.docId, lang: input.lang as CheckLang, amountsOnly: false, now: now(),
  });
  const replay: Pick<Session, "sampleTest"> = input.sitekey === "demo_loan" && input.sampleTest === true ? { sampleTest: true } : {};
  await db.put(`sessions/${session.id}`, { ...session, ...replay }, null);
  return { ...viewOf(doc, session), ...replay };
}

export async function load({ db, now }: Deps, id: string) {
  const entry = ID.test(id) ? await db.get<Session>(`sessions/${id}`) : null;
  if (!entry || now() - entry.value.createdAt > SESSION_LIFE_MS) throw new ServiceError("not_found", 404);
  const doc = await docFor(db, entry.value.docId);
  if (!doc) throw new ServiceError("not_found", 404);
  return { ...entry, doc };
}

export type Input =
  | { readonly turn: number; readonly text: string }
  | { readonly turn: number; readonly audio: Blob }
  | { readonly turn: number; readonly action: "continue" | "yes" | "no" };

export async function answer(deps: Deps, id: string, input: Input): Promise<View> {
  const { db, sarvam, now } = deps;
  const { value: session, version, doc } = await load(deps, id);
  if (input.turn !== session.turn) throw new ServiceError("old_turn", 409, viewOf(doc, session));
  const budget = isSample(session.docId) ? spend : spendOnPortal;
  const { lang } = session;
  const { kind } = stepOf(doc, session);

  let reply: Answer;
  let heard: string | null = null;
  let callsAllowed = true;
  if ("action" in input) reply = input.action === "continue" ? { type: "continue" } : { type: "confirm", yes: input.action === "yes" };
  // Nothing is paid for unless Yaani is waiting for an answer.
  else if (session.status !== "active" || (kind !== "guess" && kind !== "check")) throw new ServiceError("bad_request", 400);
  else if ("text" in input) {
    if (input.text.length > MAX_TEXT) throw new ServiceError("bad_request", 400);
    heard = input.text.trim();
    const needsEnglish = isMoreCheck(lang) && !readsAlone(heard, lang, kind);
    callsAllowed = await budget(db, needsEnglish ? PUT_INTO_ENGLISH + JUDGE : JUDGE, now());
    ({ reply, callsAllowed } = await gradable(deps, lang, kind, { said: heard, english: null, spoken: false }, callsAllowed));
  } else {
    if (input.audio.size === 0 || input.audio.size > MAX_AUDIO_BYTES) throw new ServiceError("bad_request", 400);
    if (await wavHasNoSpeech(input.audio)) throw new ServiceError("not_heard", 422);
    if (!(await budget(db, HEAR + JUDGE + (isMoreCheck(lang) ? PUT_INTO_ENGLISH : 0), now()))) throw new ServiceError("voice_paused", 503);
    try {
      const { original, english } = await sarvam.transcribe(input.audio, lang);
      heard = original;
      ({ reply, callsAllowed } = await gradable(deps, lang, kind, { said: original, english: lang === "en" ? null : english, spoken: true }, true));
    } catch (error) {
      if (error instanceof SarvamError) {
        console.error(error.message);
        throw new ServiceError("voice_unavailable", 503);
      }
      throw error;
    }
  }

  const next = await respond(doc, session, reply, sarvam, callsAllowed, now());
  if (next === "bad_request") throw new ServiceError("bad_request", 400);
  // Only one answer per turn is saved, so answers sent together cannot buy extra tries.
  if (!(await db.put(`sessions/${id}`, toSave(next), version))) throw new ServiceError("old_turn", 409, viewOf(doc, (await load(deps, id)).value));
  if (next.status !== "active") {
    await Promise.all([saveReceipt(db, doc, next), next.sampleTest ? undefined : countResult(db, doc, next)]);
  }
  return viewOf(doc, next, heard);
}

/** Code reads an amount alone, English, and the digits of a guess without any help. */
const readsAlone = (said: string, lang: MoreCheckLang, kind: "guess" | "check") => readAlone(said, lang) !== null || (kind === "guess" && /\d/.test(inFigures(said, lang)));

/**
 * The words to grade. Typed answers are graded as typed: a machine translation can change "will be short" into "a little less".
 * Our code can't read the newer languages, so those answers are put into English first, or left as "unsure" if that isn't safe.
 */
async function gradable({ sarvam }: Deps, lang: CheckLang, kind: "guess" | "check", heard: { said: string; english: string | null; spoken: boolean }, callsAllowed: boolean): Promise<{ reply: Answer; callsAllowed: boolean }> {
  const { said, english, spoken } = heard;
  if (!isMoreCheck(lang)) return { reply: { type: "said", original: said, english, spoken, lang }, callsAllowed };
  const unsure: Answer = { type: "unsure", said: inFigures(said, lang) };
  const alone = readAlone(said, lang);
  if (alone === null && (!callsAllowed || readsAlone(said, lang, kind))) return { reply: unsure, callsAllowed };
  try {
    const original = alone ?? (await inEnglish(sarvam, said, lang));
    return { reply: original === null ? unsure : { type: "said", original, english, spoken, lang: "en" }, callsAllowed };
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    console.error(error.message);
    return { reply: unsure, callsAllowed: false };
  }
}

async function saveReceipt(db: Store, doc: CheckDoc, session: Session) {
  const receipt: Receipt = {
    docId: session.docId, docHash: termsHash(doc.pub.terms), lang: session.lang, guess: session.guess,
    status: session.status as Receipt["status"], completedAt: session.completedAt!,
    points: Object.entries(session.counts).map(([point, { misses, status }]) => ({ id: point, misses, status })),
  };
  await db.put(`receipts/${session.receiptId}`, receipt, null);
}

/** The person pressed Agree. Makes a token for the site, replacing any earlier one. */
export async function agree(deps: Deps, id: string): Promise<{ token: string }> {
  const { db, now } = deps;
  const { value: session, version, doc } = await load(deps, id);
  if (!canAgree(session, now())) throw new ServiceError("not_passed", 403);
  const { token, tokenHash } = await mint(db, session, doc.pub.terms, now());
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
export async function clipAllowed(deps: Deps, id: string, clip: string): Promise<{ lang: CheckLang; speak: (() => Promise<Uint8Array<ArrayBuffer>>) | null } | null> {
  const { value, doc } = await load(deps, id);
  if (!value.said.includes(clip)) return null;
  const { lang } = value;
  // The samples and the common replies were recorded ahead of time. A portal document's own lines are spoken when first needed.
  const isOwn = !isSample(value.docId) && Object.hasOwn(doc.fixture.scripts, clip);
  return { lang, speak: !isOwn && isRecorded(lang, clip) ? null : () => speakOnce(deps, linesFor(doc, lang).script(clip), lang, isOwn ? spendOnPortal : spend) };
}

/** Speaks a line and keeps the recording, so each line is paid for once. */
export async function speakOnce({ db, sarvam, now }: Deps, text: string, lang: SpokenLang, pay = spendOnPortal, calls = 1): Promise<Uint8Array<ArrayBuffer>> {
  const key = `speech/${lang}/${hash(text)}`;
  const kept = await db.get<{ mp3: string }>(key);
  if (kept) return new Uint8Array(Buffer.from(kept.value.mp3, "base64"));
  if (!(await pay(db, calls, now()))) throw new ServiceError("voice_paused", 503);
  try {
    const audio = await sarvam.speak(text, lang);
    await db.put(key, { mp3: Buffer.from(audio).toString("base64") }, null);
    return audio;
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    console.error(error.message);
    throw new ServiceError("voice_unavailable", 503);
  }
}

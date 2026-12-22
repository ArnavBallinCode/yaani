import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { publicDocs, type DocId } from "@yaani/core";
import type { Session } from "./engine";
import { sites } from "./sites";
import type { Store } from "./store";

export const TOKEN_LIFE_MS = 5 * 60_000;
/** How long after passing a person can still press Agree. */
export const PASS_LIFE_MS = 30 * 60_000;

interface StoredToken {
  readonly siteKey: string;
  readonly docId: DocId;
  readonly docHash: string;
  readonly language: string;
  readonly checksPassed: number;
  readonly completedAt: number;
  readonly expiresAt: number;
  readonly used: boolean;
}

export interface Verification {
  readonly success: boolean;
  readonly outcome?: "understood";
  readonly doc_id?: DocId;
  readonly doc_hash?: string;
  readonly language?: string;
  readonly checks_passed?: number;
  readonly completed_at?: string;
  readonly error_codes: readonly string[];
}

export const newId = () => randomBytes(24).toString("base64url");
const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const docHash = (docId: DocId) => `sha256:${hash(publicDocs[docId].terms)}`;
const keyOf = (tokenHash: string) => `tokens/${tokenHash}`;

export const canAgree = (session: Session, now: number) =>
  session.status === "passed" && session.completedAt !== null && now - session.completedAt <= PASS_LIFE_MS;

/** Creates a token for a passed session. The caller saves `tokenHash` on the session, and drops the older token. */
export async function mint(db: Store, session: Session, now: number): Promise<{ token: string; tokenHash: string }> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hash(token);
  const stored: StoredToken = {
    siteKey: session.siteKey, docId: session.docId, docHash: docHash(session.docId), language: `${session.lang}-IN`,
    checksPassed: Object.values(session.counts).filter(({ status }) => status === "passed").length,
    completedAt: session.completedAt!, expiresAt: now + TOKEN_LIFE_MS, used: false,
  };
  if (!(await db.put(keyOf(tokenHash), stored, null))) throw new Error("Token clash");
  return { token, tokenHash };
}

export const revoke = (db: Store, tokenHash: string) => db.delete(keyOf(tokenHash));

const fail = (code: string): Verification => ({ success: false, error_codes: [code] });

function siteWithSecret(secret: string): string | null {
  const given = createHash("sha256").update(secret).digest();
  let found: string | null = null;
  for (const [key, { secretEnv }] of Object.entries(sites)) {
    const expected = process.env[secretEnv] ?? (process.env.NODE_ENV === "production" ? undefined : `local-${key}`);
    if (expected && timingSafeEqual(given, createHash("sha256").update(expected).digest())) found = key;
  }
  return found;
}

/** One store write marks the token as used, so of two requests at once only one succeeds. */
export async function verify(db: Store, secret: unknown, response: unknown, now: number): Promise<Verification> {
  if (typeof secret !== "string" || !secret) return fail("missing-input-secret");
  const siteKey = siteWithSecret(secret);
  if (!siteKey) return fail("invalid-input-secret");
  if (typeof response !== "string" || !response) return fail("missing-input-response");
  if (response.length > 200) return fail("invalid-input-response");
  const key = keyOf(hash(response));
  const entry = await db.get<StoredToken>(key);
  if (!entry || entry.value.siteKey !== siteKey) return fail("invalid-input-response");
  const token = entry.value;
  if (token.used || token.expiresAt < now) return fail("timeout-or-duplicate");
  if (!(await db.put(key, { ...token, used: true }, entry.version))) return fail("timeout-or-duplicate");
  return {
    success: true, outcome: "understood", doc_id: token.docId, doc_hash: token.docHash, language: token.language,
    checks_passed: token.checksPassed, completed_at: new Date(token.completedAt).toISOString(), error_codes: [],
  };
}

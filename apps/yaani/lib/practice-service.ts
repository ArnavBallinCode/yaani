// Opens a practice call with Sarvam Voice Agents. Every call costs money, so the limits come first and fail closed.
import { belowLimit } from "./limits";
import { ServiceError } from "./service";
import type { Store } from "./store";

const RUNTIME = "https://apps.sarvam.ai/api/app-runtime";
const TRIES = 4;
const WAIT_MS = 10_000;

/** An empty setting means the default. Anything that isn't a whole number means no calls at all. */
function limit(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  return /^\d+$/.test(value) ? Number(value) : 0;
}
const perDay = () => limit(process.env.YAANI_PRACTICE_CALLS_A_DAY, 5);
const inAll = () => limit(process.env.YAANI_PRACTICE_CALLS_TOTAL, 5);

function agent() {
  const { SARVAM_ORG_ID: org, SARVAM_WORKSPACE_ID: workspace, SARVAM_APP_ID: app } = process.env;
  const key = process.env.SARVAM_VOICE_API_KEY || process.env.SARVAM_API_KEY;
  return org && workspace && app && key ? { org, workspace, app, key } : null;
}

export const isCallOpen = (): boolean => agent() !== null && perDay() > 0 && inAll() > 0;

const dailyKey = (now: number) => `practice/${new Date(now).toISOString().slice(0, 10)}`;

/** Advisory only. Signing still claims a slot because another visitor can start a call meanwhile. */
export async function canStartCall(db: Store, now: number, ip: string): Promise<boolean> {
  if (!isCallOpen()) return false;
  const [total, today, available] = await Promise.all([
    db.get<number>("practice/all"), db.get<number>(dailyKey(now)), belowLimit(db, "practice", ip, now),
  ]);
  return available && (total?.value ?? 0) < inAll() && (today?.value ?? 0) < perDay();
}

/** Takes one from a counter. Unlike `increment`, a count that can't be saved is a refusal. */
async function take(db: Store, key: string, most: number): Promise<boolean> {
  for (let i = 0; i < TRIES; i++) {
    const entry = await db.get<number>(key);
    const used = entry?.value ?? 0;
    if (used >= most) return false;
    if (await db.put(key, used + 1, entry?.version ?? null)) return true;
  }
  return false;
}

export async function claimCall(db: Store, now: number): Promise<boolean> {
  return (await take(db, dailyKey(now), perDay())) && (await take(db, "practice/all", inAll()));
}

/** Gets an address that works for one call. A failed call still counts, so nothing can retry its way through the credits. */
export async function signedCall({ db, now }: { db: Store; now: () => number }, get: typeof fetch = fetch): Promise<{ url: string; reference_id: string }> {
  const to = agent();
  if (!to || !isCallOpen()) throw new ServiceError("voice_unavailable", 503);
  if (!(await claimCall(db, now()))) throw new ServiceError("voice_paused", 429);
  const path = [to.org, to.workspace, to.app].map(encodeURIComponent);
  const response = await get(`${RUNTIME}/orgs/${path[0]}/workspaces/${path[1]}/apps/${path[2]}/url?interaction_type=call`, {
    headers: { "X-API-Key": to.key }, cache: "no-store", signal: AbortSignal.timeout(WAIT_MS),
  }).catch(() => null);
  const body = response?.ok ? ((await response.json().catch(() => null)) as { url?: unknown; reference_id?: unknown } | null) : null;
  if (typeof body?.url !== "string" || typeof body.reference_id !== "string" || !/^wss:\/\/([\w-]+\.)*sarvam\.ai\//.test(body.url)) {
    console.error("Practice call failed:", response?.status ?? "no reply");
    throw new ServiceError("voice_unavailable", 503);
  }
  return { url: body.url, reference_id: body.reference_id };
}

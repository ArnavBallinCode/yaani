import { allow, visitor, type LIMITS } from "./limits";
import { createSarvam } from "./sarvam";
import { ServiceError, type Deps } from "./service";
import { store } from "./store";
import type { Failure } from "./view";

/** How long a visit waits for a busy Sarvam, where that should be short. Without Sarvam, code can still read an amount and our word lists still hear a question. */
const PATIENCE_MS: Partial<Record<keyof typeof LIMITS, number>> = { answers: 3_000, practiceLines: 1_000 };

export const deps = (patienceMs?: number): Deps => ({
  db: store(),
  sarvam: createSarvam({ key: process.env.SARVAM_API_KEY, secondaryKey: process.env.SARVAM_API_KEY_SECONDARY, patienceMs }),
  now: Date.now,
});

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Runs a route: checks the visitor's limit, then turns errors into codes. Nothing a person said is logged. */
export async function handle(request: Request, limit: keyof typeof LIMITS | null, run: (deps: Deps) => Promise<unknown>): Promise<Response> {
  try {
    const d = deps(limit ? PATIENCE_MS[limit] : undefined);
    if (limit && !(await allow(d.db, limit, visitor(request)))) return json({ error: "too_many" } satisfies Failure, 429);
    const body = await run(d);
    return body instanceof Response ? body : json(body);
  } catch (error) {
    if (error instanceof ServiceError) return json({ error: error.code, ...(error.view ? { view: error.view } : {}) } satisfies Failure, error.status);
    console.error("Route failed:", error instanceof Error ? error.name : "unknown");
    return json({ error: "server" } satisfies Failure, 500);
  }
}

export async function readJson(request: Request, maxBytes = 20_000): Promise<Record<string, unknown>> {
  if (Number(request.headers.get("content-length") ?? 0) > maxBytes) throw new ServiceError("bad_request", 413);
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new ServiceError("bad_request", 400);
  return body as Record<string, unknown>;
}

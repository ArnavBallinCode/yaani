import { cookies } from "next/headers";
import { handle } from "./http";
import type { LIMITS } from "./limits";
import { ownerOf, PortalError } from "./portal";
import type { Deps } from "./service";

const COOKIE = "yaani_portal";
const options = { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/" } as const;

export const portalKey = async () => (await cookies()).get(COOKIE)?.value;
export const keepKey = async (key: string) => void (await cookies()).set(COOKIE, key, { ...options, maxAge: 180 * 24 * 60 * 60 });
export const forgetKey = async () => void (await cookies()).set(COOKIE, "", { ...options, maxAge: 0 });

/** Like `handle`, and also sends back what the business can fix. */
export const portal = (request: Request, limit: keyof typeof LIMITS, run: (deps: Deps) => Promise<unknown>): Promise<Response> =>
  handle(request, limit, async (deps) => {
    try {
      return await run(deps);
    } catch (error) {
      if (error instanceof PortalError) return Response.json({ error: error.code, detail: error.detail }, { status: error.status, headers: { "Cache-Control": "no-store" } });
      throw error;
    }
  });

/** For a signed-in business. */
export const signedIn = (request: Request, run: (deps: Deps, ownerId: string) => Promise<unknown>, limit: keyof typeof LIMITS = "portal"): Promise<Response> =>
  portal(request, limit, async (deps) => run(deps, await ownerOf(deps.db, await portalKey())));

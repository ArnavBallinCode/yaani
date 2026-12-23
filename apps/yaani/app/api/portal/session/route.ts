import { readJson } from "@/lib/http";
import { ownerOf } from "@/lib/portal";
import { forgetKey, keepKey, portal } from "@/lib/portal-http";

export const POST = (request: Request) =>
  portal(request, "signups", async ({ db }) => {
    const { key } = await readJson(request);
    const given = typeof key === "string" ? key.trim() : "";
    await ownerOf(db, given);
    await keepKey(given);
    return { ok: true };
  });

export const DELETE = (request: Request) =>
  portal(request, "portal", async () => {
    await forgetKey();
    return { ok: true };
  });

import { signUp } from "@/lib/portal";
import { keepKey, portal } from "@/lib/portal-http";

/** Makes a portal key. It is shown this once. */
export const POST = (request: Request) =>
  portal(request, "signups", async (deps) => {
    const key = await signUp(deps);
    await keepKey(key);
    return { key };
  });

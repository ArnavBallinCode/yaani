import { handle } from "@/lib/http";
import { signedCall } from "@/lib/practice-service";
import { ServiceError } from "@/lib/service";

/** Sarvam's SDK asks here for a call. The names in its path are ignored, so nobody can reach another agent with our key. */
export const GET = (request: Request) =>
  handle(request, "practice", (deps) => {
    // Another website can't spend our calls from its visitors' browsers.
    if (request.headers.get("sec-fetch-site") !== "same-origin") throw new ServiceError("not_allowed", 403);
    return signedCall(deps);
  });

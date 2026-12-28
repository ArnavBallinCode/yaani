import { handle, readJson } from "@/lib/http";
import { readLine } from "@/lib/practice-read";
import { ServiceError } from "@/lib/service";

export const maxDuration = 15;

/** What one line from a practice call asks. Without an answer, the page's own word lists read alone. */
export const POST = (request: Request) => handle(request, "practiceLines", async (deps) => {
  // Another website can't spend our calls from its visitors' browsers.
  if (request.headers.get("sec-fetch-site") !== "same-origin") throw new ServiceError("not_allowed", 403);
  return readLine(deps, await readJson(request, 4_000));
});

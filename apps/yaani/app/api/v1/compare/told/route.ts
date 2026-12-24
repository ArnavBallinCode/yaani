import { hearTold } from "@/lib/compare";
import { handle } from "@/lib/http";
import { MAX_AUDIO_BYTES, ServiceError } from "@/lib/service";

export const maxDuration = 60;

/** Turns what a person says they were told into text, for them to check. Only their own voice is recorded. */
export const POST = (request: Request) => handle(request, "questions", async (deps) => {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES + 10_000) throw new ServiceError("bad_request", 413);
  const form = await request.formData();
  return hearTold(deps, form.get("audio"), form.get("lang"));
});

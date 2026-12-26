import { askHelp } from "@/lib/help";
import { handle, readJson } from "@/lib/http";
import { MAX_AUDIO_BYTES, ServiceError } from "@/lib/service";

export const maxDuration = 60;

/** A question for the "Ask in your language" box, typed or recorded. */
export const POST = (request: Request) => handle(request, "questions", async (deps) => {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) return askHelp(deps, await readJson(request, 4_000));
  if (Number(request.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES + 10_000) throw new ServiceError("bad_request", 413);
  const form = await request.formData();
  return askHelp(deps, { audio: form.get("audio"), lang: form.get("lang") });
});

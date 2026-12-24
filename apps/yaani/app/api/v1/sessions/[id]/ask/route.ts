import { askInSession } from "@/lib/ask";
import { handle, readJson } from "@/lib/http";
import { MAX_AUDIO_BYTES, ServiceError } from "@/lib/service";

export const maxDuration = 60;
/** A question and the few before it, with their lines. */
const MAX_ASK_BYTES = 40_000;
export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(request, "questions", async (deps) => askInSession(deps, (await params).id, await readInput(request)));

async function readInput(request: Request): Promise<({ question: unknown } | { audio: Blob }) & { earlier?: unknown }> {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    const { question, earlier } = await readJson(request, MAX_ASK_BYTES);
    return { question, earlier };
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES + MAX_ASK_BYTES) throw new ServiceError("bad_request", 413);
  const form = await request.formData();
  const [audio, earlier] = [form.get("audio"), form.get("earlier")];
  if (!(audio instanceof Blob)) throw new ServiceError("bad_request", 400);
  return { audio, earlier: earlier === null ? undefined : parse(earlier) };
}

/** Null is refused later, like any other bad memory. */
function parse(value: FormDataEntryValue): unknown {
  try {
    return JSON.parse(String(value));
  } catch {
    return null;
  }
}

import { askInSession } from "@/lib/ask";
import { handle, readJson } from "@/lib/http";
import { MAX_AUDIO_BYTES, ServiceError } from "@/lib/service";

export const maxDuration = 60;
export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(request, "questions", async (deps) => askInSession(deps, (await params).id, await readInput(request)));

async function readInput(request: Request): Promise<{ question: unknown } | { audio: Blob }> {
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) return { question: (await readJson(request)).question };
  if (Number(request.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES + 10_000) throw new ServiceError("bad_request", 413);
  const audio = (await request.formData()).get("audio");
  if (!(audio instanceof Blob)) throw new ServiceError("bad_request", 400);
  return { audio };
}

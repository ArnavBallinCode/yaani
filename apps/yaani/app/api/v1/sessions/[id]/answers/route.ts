import { handle, readJson } from "@/lib/http";
import { answer, MAX_AUDIO_BYTES, ServiceError, type Input } from "@/lib/service";

export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(request, "answers", async (deps) => answer(deps, (await params).id, await readInput(request)));

async function readInput(request: Request): Promise<Input> {
  if (request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    if (Number(request.headers.get("content-length") ?? 0) > MAX_AUDIO_BYTES + 10_000) throw new ServiceError("bad_request", 413);
    const form = await request.formData();
    const audio = form.get("audio");
    const turn = Number(form.get("turn") ?? Number.NaN);
    if (!(audio instanceof Blob) || !Number.isInteger(turn)) throw new ServiceError("bad_request", 400);
    return { turn, audio };
  }
  const { turn, text, action } = await readJson(request);
  if (!Number.isInteger(turn)) throw new ServiceError("bad_request", 400);
  if (typeof text === "string") return { turn: turn as number, text };
  if (action === "continue" || action === "yes" || action === "no") return { turn: turn as number, action };
  throw new ServiceError("bad_request", 400);
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import { handle } from "@/lib/http";
import { clipAllowed, ServiceError } from "@/lib/service";

/** Plays a recording. It takes a script's name, never text. */
export const GET = (request: Request, { params }: { params: Promise<{ clip: string }> }) =>
  handle(request, null, async (deps) => {
    const { clip } = await params;
    const allowed = await clipAllowed(deps, new URL(request.url).searchParams.get("s") ?? "", clip);
    if (!allowed) throw new ServiceError("not_found", 404);
    const file = allowed.speak ? await allowed.speak() : await readFile(path.join(process.cwd(), "audio", allowed.lang, `${clip}.mp3`)).catch(() => null);
    if (!file) throw new ServiceError("not_found", 404);
    return new Response(new Uint8Array(file), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=3600" } });
  });

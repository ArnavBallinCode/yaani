import { handle, readJson } from "@/lib/http";
import { speakLine } from "@/lib/summary";

export const POST = (request: Request) =>
  handle(request, "speech", async (deps) =>
    new Response(await speakLine(deps, await readJson(request)), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } }));

import { speakHelp } from "@/lib/help";
import { handle, readJson } from "@/lib/http";

export const maxDuration = 60;
export const POST = (request: Request) =>
  handle(request, "speech", async (deps) =>
    new Response(await speakHelp(deps, await readJson(request, 1_000)), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } }));

import { handle, readJson } from "@/lib/http";
import { summarise } from "@/lib/summary";

export const maxDuration = 60;
export const POST = (request: Request) => handle(request, "summaries", async (deps) => summarise(deps, await readJson(request, 1_000_000)));

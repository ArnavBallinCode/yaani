import { compare } from "@/lib/compare";
import { handle, readJson } from "@/lib/http";

export const maxDuration = 60;
export const POST = (request: Request) => handle(request, "summaries", async (deps) => compare(deps, await readJson(request, 1_000_000)));

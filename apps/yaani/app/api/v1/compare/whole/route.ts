import { explainWhole } from "@/lib/compare-whole";
import { handle, readJson } from "@/lib/http";

export const maxDuration = 60;
export const POST = (request: Request) => handle(request, "summaries", async (deps) => explainWhole(deps, await readJson(request, 1_000_000)));

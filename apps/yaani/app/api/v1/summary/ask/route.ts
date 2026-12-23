import { askPage } from "@/lib/ask";
import { handle, readJson } from "@/lib/http";

export const maxDuration = 60;
export const POST = (request: Request) => handle(request, "questions", async (deps) => askPage(deps, await readJson(request, 1_000_000)));

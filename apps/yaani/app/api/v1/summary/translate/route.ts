import { handle, readJson } from "@/lib/http";
import { translateMore } from "@/lib/summary-more";

export const maxDuration = 60;
export const POST = (request: Request) => handle(request, "translations", async (deps) => translateMore(deps, await readJson(request)));

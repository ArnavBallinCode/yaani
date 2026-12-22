import { handle, readJson } from "@/lib/http";
import { start } from "@/lib/service";

export const POST = (request: Request) => handle(request, "sessions", async (deps) => start(deps, await readJson(request)));

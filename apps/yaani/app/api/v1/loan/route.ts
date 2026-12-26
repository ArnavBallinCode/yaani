import { handle, readJson } from "@/lib/http";
import { priceLoan } from "@/lib/loan";

/** Uses no model. It is on the server only to sign the lines, so that they can be read aloud. */
export const POST = (request: Request) => handle(request, "questions", async () => priceLoan(await readJson(request)));

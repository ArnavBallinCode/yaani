import { handle, readJson } from "@/lib/http";
import { compareOffers } from "@/lib/offers";
export const POST = (request: Request) =>
  handle(request, "questions", async () => compareOffers(await readJson(request)));

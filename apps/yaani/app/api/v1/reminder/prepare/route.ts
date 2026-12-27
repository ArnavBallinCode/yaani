import { LANGS } from "@yaani/core";
import { handle, readJson } from "@/lib/http";
import { checkReminderOrigin, prepareReminder } from "@/lib/reminder";
import { ServiceError } from "@/lib/service";

export const POST = (request: Request) => handle(request, "reminderChecks", async deps => {
  checkReminderOrigin(request);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    throw new ServiceError("bad_request", 400);
  const body = await readJson(request, 64);
  const lang = LANGS.find(code => code === body.lang);
  if (!lang || Object.keys(body).length !== 1) throw new ServiceError("bad_request", 400);
  return { ticket: await prepareReminder(deps, lang) };
});

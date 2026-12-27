import { handle } from "@/lib/http";
import { checkReminderOrigin, makeReminder } from "@/lib/reminder";
import { ServiceError } from "@/lib/service";

export const maxDuration = 60;

export const POST = (request: Request) => handle(request, "reminders", async deps => {
  checkReminderOrigin(request);
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) throw new ServiceError("bad_request", 400);
  const size = Number(request.headers.get("content-length"));
  if (!Number.isSafeInteger(size) || size <= 0 || size > 490_000) throw new ServiceError("bad_request", 413);
  const form = await request.formData().catch(() => null);
  if (!form) throw new ServiceError("bad_request", 400);
  const result = await makeReminder(deps, form);
  return new Response(result, { headers: { "Content-Type": "audio/wav", "Cache-Control": "private, no-store" } });
});

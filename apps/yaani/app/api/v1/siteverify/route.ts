import { handle, readJson } from "@/lib/http";
import { verify } from "@/lib/tokens";

/** Server to server. Takes JSON or a form, as other verification services do. */
export const POST = (request: Request) =>
  handle(request, "verify", async ({ db, now }) => {
    const isForm = request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded");
    const body = isForm ? Object.fromEntries(await request.formData()) : await readJson(request);
    return verify(db, body.secret, body.response, now());
  });

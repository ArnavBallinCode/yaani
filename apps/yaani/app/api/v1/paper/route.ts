import { handle } from "@/lib/http";
import { MAX_PAPER, readPaper } from "@/lib/paper";
import { ServiceError } from "@/lib/service";

export const maxDuration = 60;

/** Reads a photo, a scan or a PDF. The body is the file itself. */
export const POST = (request: Request) => handle(request, "summaries", async (deps) => {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_PAPER) throw new ServiceError("bad_file", 413);
  return readPaper(deps, new Uint8Array(await request.arrayBuffer()));
});

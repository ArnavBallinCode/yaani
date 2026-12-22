import { handle } from "@/lib/http";
import { agree } from "@/lib/service";

export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(request, "answers", async (deps) => agree(deps, (await params).id));

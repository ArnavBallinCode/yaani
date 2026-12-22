import { handle } from "@/lib/http";
import { receiptIdFor } from "@/lib/service";

export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(request, "answers", async (deps) => ({ path: `/r/${await receiptIdFor(deps, (await params).id)}` }));

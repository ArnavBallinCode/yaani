import { readJson } from "@/lib/http";
import { publish } from "@/lib/portal";
import { signedIn } from "@/lib/portal-http";

export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  signedIn(request, async (deps, ownerId) => publish(deps, ownerId, (await params).id, await readJson(request)));

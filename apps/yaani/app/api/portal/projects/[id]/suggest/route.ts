import { signedIn } from "@/lib/portal-http";
import { suggest } from "@/lib/suggest";

export const maxDuration = 30;
export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  signedIn(request, async (deps, ownerId) => suggest(deps, ownerId, (await params).id), "suggestions");

import { renewSecret } from "@/lib/portal";
import { signedIn } from "@/lib/portal-http";

export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  signedIn(request, async (deps, ownerId) => renewSecret(deps, ownerId, (await params).id));

import { readJson } from "@/lib/http";
import { deleteProject, getProject, updateProject } from "@/lib/portal";
import { signedIn } from "@/lib/portal-http";

interface Context {
  params: Promise<{ id: string }>;
}

export const GET = (request: Request, { params }: Context) => signedIn(request, async ({ db }, ownerId) => getProject(db, ownerId, (await params).id));
export const PATCH = (request: Request, { params }: Context) =>
  signedIn(request, async (deps, ownerId) => updateProject(deps, ownerId, (await params).id, await readJson(request, 1_000_000)));
export const DELETE = (request: Request, { params }: Context) =>
  signedIn(request, async (deps, ownerId) => {
    await deleteProject(deps, ownerId, (await params).id);
    return { ok: true };
  });

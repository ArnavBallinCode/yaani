import { readJson } from "@/lib/http";
import { createProject, listProjects } from "@/lib/portal";
import { signedIn } from "@/lib/portal-http";

const MAX_BYTES = 1_000_000;

export const GET = (request: Request) => signedIn(request, ({ db }, ownerId) => listProjects(db, ownerId));
export const POST = (request: Request) => signedIn(request, async (deps, ownerId) => createProject(deps, ownerId, await readJson(request, MAX_BYTES)));

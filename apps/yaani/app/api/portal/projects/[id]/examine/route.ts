import { createAgents } from "@/lib/agents";
import { examine } from "@/lib/examiner";
import { readJson } from "@/lib/http";
import { signedIn } from "@/lib/portal-http";

/** The agent writes a page of answers first, which takes up to a minute. */
export const maxDuration = 60;
export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  signedIn(request, async (deps, ownerId) => {
    const agents = createAgents({ key: process.env.SARVAM_API_KEY });
    return examine({ ...deps, agents }, ownerId, (await params).id, await readJson(request, 1_000));
  }, "exams");

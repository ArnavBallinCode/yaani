import { handle } from "@/lib/http";
import { visitor } from "@/lib/limits";
import { canStartCall } from "@/lib/practice-service";

export const dynamic = "force-dynamic";

export const GET = (request: Request) => handle(request, null, async ({ db, now }) => ({
  isOpen: await canStartCall(db, now(), visitor(request)),
}));

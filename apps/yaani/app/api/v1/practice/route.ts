import { handle } from "@/lib/http";
import { isCallOpen } from "@/lib/practice-service";

export const dynamic = "force-dynamic";

export const GET = (request: Request) => handle(request, null, async () => ({ isOpen: isCallOpen() }));

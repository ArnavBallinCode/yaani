import { evidence } from "@/lib/public-evidence";

export const dynamic = "force-static";
export function GET() {
  return Response.json(evidence);
}

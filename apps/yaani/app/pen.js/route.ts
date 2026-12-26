import { readFile } from "node:fs/promises";
import { asOneModule } from "@/lib/pen-file";

export const dynamic = "force-static";

/** The character, for v1.js to load from any website. */
export async function GET() {
  const [paper, pen] = await Promise.all([readFile("embed/paper.js", "utf8"), readFile("embed/pen.js", "utf8")]);
  return new Response(asOneModule(paper, pen), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" },
  });
}

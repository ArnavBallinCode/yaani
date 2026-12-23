import { readFile } from "node:fs/promises";

export const dynamic = "force-static";

/** The pen as a module, so v1.js can load it from any website. */
export async function GET() {
  return new Response(await readFile("embed/pen.js", "utf8"), {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" },
  });
}

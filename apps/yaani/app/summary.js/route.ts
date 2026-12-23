import { readFile } from "node:fs/promises";

export const dynamic = "force-static";

/** One file for websites: the page reader it shares with the extension, then the button and the panel. */
export async function GET() {
  const [page, embed] = await Promise.all([readFile("../extension/page.js", "utf8"), readFile("embed/summary.js", "utf8")]);
  return new Response(`(() => {\nif (globalThis.yaaniSummary) return;\nglobalThis.yaaniSummary = true;\nconst script = document.currentScript;\n${page}\n${embed}})();\n`, {
    headers: { "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "public, max-age=300", "Access-Control-Allow-Origin": "*" },
  });
}

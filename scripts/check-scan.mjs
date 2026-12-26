// Optional public example. Run with --live to spend real reader calls. No files
// supplied by the caller, document text, voice data or signed lines are printed.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { setTimeout as pause } from "node:timers/promises";
import { publicDocs } from "../packages/core/src/fixtures/public.ts";
import { READ_LANGS, isMore, hasVoice, SCRIPTS } from "../apps/yaani/lib/summary-view.ts";

const origin = "https://yaani.angarkar.tech";
const page = publicDocs["udaan-loan-v1"];
const png = readFileSync(new URL("../apps/yaani/public/examples/fictional-loan.png", import.meta.url));
const hash = createHash("sha256").update(png).digest("hex");
if (!page.fictional || hash !== "56cc9f19f2d3bc1ec814f97823a44370f86a17dfdaad0ba4e1f32d48d13783f6") {
  throw new Error("Use the original public image.");
}
if (process.argv.length !== 3 || process.argv[2] !== "--live") {
  console.log("Verified local sample. To test the public service once, run node scripts/check-scan.mjs --live");
  process.exit(0);
}

const result = { utc: new Date().toISOString(), image: hash, languages: [] };
const normal = text => text.toLowerCase().replace(/[^\p{L}\p{Nd}]/gu, "");
let stage;
async function send(path, data) {
  stage = path;
  const response = await fetch(origin + "/api/v1/" + path, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(65_000),
    headers: { Origin: origin, "Content-Type": data === png ? "image/png" : "application/json" },
    body: data === png ? data : JSON.stringify(data),
  });
  if (!response.ok) {
    result.http = response.status;
    throw new Error();
  }
  if (path !== "summary/speech") return response.json();
  const audio = Buffer.from(await response.arrayBuffer());
  return response.headers.get("content-type")?.startsWith("audio/") && audio.length > 1500 &&
    (audio.toString("ascii", 0, 3) === "ID3" || (audio[0] === 0xff && (audio[1] & 0xe0) === 0xe0));
}

try {
  const { text } = await send("paper", png);
  const clauses = page.terms.split("\n");
  result.clauses = clauses.length;
  result.matched = clauses.filter(line => normal(text).includes(normal(line))).length;
  if (result.matched !== clauses.length) throw new Error();

  // The reader can submit the OCR result after review. Never replace it with the fixture.
  const { points, partial } = await send("summary", { kind: "page", text });
  result.points = points.length;
  result.partial = partial;
  result.quotes = points.filter(p => p.quote?.trim() && text.includes(p.quote)).length;
  if (!points.length || result.quotes !== points.length) throw new Error();

  const english = points.map(p => p.lines.en);
  for (const lang of READ_LANGS) {
    const row = { lang };
    result.languages.push(row);
    const { lines, models } = isMore(lang)
      ? await send("summary/translate", { lang, lines: english })
      : { lines: points.map(p => p.lines[lang]) };
    if (lines.length !== points.length) throw new Error();
    const accepted = lines.filter(Boolean);
    if (accepted.some(line => !line.signature || !SCRIPTS[lang].test(line.text))) throw new Error();
    row.accepted = accepted.length;
    if (isMore(lang)) {
      if (models.length !== lines.length || lines.some((line, i) =>
        line ? !["mayura:v1", "sarvam-translate:v1"].includes(models[i]) : models[i] !== null)) throw new Error();
      row.mayura = models.filter(model => model === "mayura:v1").length;
      row.formal = models.filter(model => model === "sarvam-translate:v1").length;
    }
    row.audio = !hasVoice(lang) ? "text-only" : !accepted.length ? "withheld" :
      await send("summary/speech", { lang, ...accepted[0] }) ? "returned" : "unavailable";
    if (row.audio === "unavailable") throw new Error();
    await pause(900);
  }
} catch {
  result.stoppedAt = stage;
  process.exitCode = 1;
}
console.log(JSON.stringify(result, null, 2));

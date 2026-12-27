// Records every fixed line with Sarvam Bulbul, then listens to each recording with Saaras and compares it with the line.
// Usage: node --env-file=.env scripts/make-audio.mjs [--spend] [--only bn,ta] [--force]
// Without --spend it only shows what is left to record, and about how many rupees that would cost.
// Only new or changed lines are recorded. apps/yaani/audio/manifest.json remembers the text of each one.
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import { createServer } from "vite";
import { makeCues } from "./cues.mjs";
import { recordedLines } from "./lines.mjs";

const OUT = "apps/yaani/audio";
const RUPEES_A_LETTER = 2 / 1_000;
const RUPEES_A_SECOND = 0.49 / 60;
const LETTERS_A_SECOND = 13;
/** Below this share of a line's words, somebody should listen to it. */
const ENOUGH_WORDS = 0.6;
const option = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);

const vite = await createServer({ configFile: false, resolve: { alias: { "@": `${process.cwd()}/apps/yaani`, "@yaani/core/server": `${process.cwd()}/packages/core/src/server.ts`, "@yaani/core": `${process.cwd()}/packages/core/src/index.ts` } }, server: { middlewareMode: true, hmr: false, watch: null }, logLevel: "error" });
const load = (path) => vite.ssrLoadModule(path);
const { LANGS, readAmounts } = await load("/packages/core/src/index.ts");
const { VOICES, languageCode } = await load("/apps/yaani/lib/sarvam.ts");
const { plainDigits } = await load("/apps/yaani/lib/summary-digits.ts");

const manifest = JSON.parse(await readFile(`${OUT}/manifest.json`, "utf8").catch(() => "{}"));
const hash = ({ said, lang }) => createHash("sha256").update(`${VOICES[lang]}|${said}`).digest("hex").slice(0, 16);
const lines = await recordedLines(load);
const only = option("--only")?.split(",");
const due = lines.filter((line) => (!only || only.includes(line.lang)) && (process.argv.includes("--force") || manifest[`${line.lang}/${line.clip}`] !== hash(line)));
const letters = due.reduce((sum, { said }) => sum + said.length, 0);
console.log(`${lines.length} lines, ${due.length} to record: ${letters} letters, about ₹${(letters * RUPEES_A_LETTER + (letters / LETTERS_A_SECOND) * RUPEES_A_SECOND).toFixed(1)}`);
if (due.length && !process.argv.includes("--spend")) {
  await vite.close();
  process.exit();
}

const key = process.env.SARVAM_API_KEY;
if (due.length && !key) throw new Error("Set SARVAM_API_KEY");
const run = promisify(execFile);
const call = async (path, body, attempt = 0) => {
  const isForm = body instanceof FormData;
  const response = await fetch(`https://api.sarvam.ai${path}`, {
    method: "POST", headers: { "api-subscription-key": key, ...(isForm ? {} : { "content-type": "application/json" }) }, body: isForm ? body : JSON.stringify(body),
  });
  if (response.ok) return response.json();
  if ([429, 500, 502, 503].includes(response.status) && attempt < 5) {
    await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
    return call(path, body, attempt + 1);
  }
  throw new Error(`${path}: ${response.status}`);
};

/** We can't read numbers written as words in the newer languages, but Saaras writes amounts in digits. */
const numbers = (text, lang) => (LANGS.includes(lang) ? readAmounts(text, lang).map(({ value }) => value) : (plainDigits(text).replaceAll(",", "").match(/\d+/g) ?? []).map(Number));
const amounts = (text, lang) => [...new Set(numbers(text, lang).filter((value) => value > 12))].sort((a, b) => a - b).join();
const words = (text) => plainDigits(text).replaceAll(",", "").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
const wordsHeard = (said, heard) => words(said).filter((word) => words(heard).includes(word)).length / words(said).length;

const problems = [];
async function record(line) {
  const { clip, lang, said } = line;
  const file = `${OUT}/${lang}/${clip}.mp3`;
  const { audios } = await call("/text-to-speech", {
    text: said, target_language_code: languageCode(lang), model: "bulbul:v4-flash", speaker: VOICES[lang], output_audio_codec: "wav", speech_sample_rate: 24000,
  });
  await mkdir(`${OUT}/${lang}`, { recursive: true });
  // One voice needs no more than this, and phones on a slow connection get it sooner.
  const encoding = run("ffmpeg", ["-v", "error", "-y", "-i", "-", "-ac", "1", "-b:a", "48k", file]);
  encoding.child.stdin.end(Buffer.from(audios[0], "base64"));
  await encoding;
  manifest[`${lang}/${clip}`] = hash(line);

  const form = new FormData();
  form.append("file", new Blob([await readFile(file)], { type: "audio/mpeg" }), "line.mp3");
  form.append("model", "saaras:v4");
  form.append("mode", "transcribe");
  form.append("language_code", languageCode(lang));
  const { transcript } = await call("/speech-to-text", form);
  const share = wordsHeard(said, transcript);
  console.log(`${lang}/${clip}: ${Math.round(share * 100)}% of its words heard. ${transcript}`);
  if (amounts(said, lang) !== amounts(transcript, lang)) problems.push({ why: "The amounts came back different", clip, lang, said, transcript });
  else if (share < ENOUGH_WORDS) problems.push({ why: "Many words came back different", clip, lang, said, transcript });
}

const queue = [...due];
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let line; (line = queue.shift()); ) await record(line).catch((error) => problems.push({ why: error.message, clip: line.clip, lang: line.lang }));
}));
await writeFile(`${OUT}/manifest.json`, `${JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2)}\n`);
await makeCues(lines.filter(({ clip, lang }) => manifest[`${lang}/${clip}`]), OUT);
await vite.close();
console.log(problems.length ? "Check these by ear:" : "Every amount came back the same.");
for (const problem of problems) console.log(problem);

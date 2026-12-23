// Records every fixed line with Sarvam Bulbul, then listens to each recording with Saaras and compares the amounts.
// Usage: node --env-file=.env scripts/make-audio.mjs [--force]
// Only new or changed lines are recorded. apps/yaani/audio/manifest.json remembers the text of each one.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "vite";
import { makeCues } from "./cues.mjs";

const key = process.env.SARVAM_API_KEY;
if (!key) throw new Error("Set SARVAM_API_KEY");
const OUT = "apps/yaani/audio";
const VOICES = { en: "simran_en_customer", hi: "ritu_hi_customer_warm", mr: "ritu_mr_insurance" };

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, logLevel: "error" });
const { commonScripts, serverFixtures, readAmounts } = { ...(await vite.ssrLoadModule("/packages/core/src/server.ts")), ...(await vite.ssrLoadModule("/packages/core/src/index.ts")) };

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

const manifest = JSON.parse(await readFile(`${OUT}/manifest.json`, "utf8").catch(() => "{}"));
const lines = [commonScripts, ...Object.values(serverFixtures).map(({ scripts }) => scripts)]
  .flatMap((scripts) => Object.entries(scripts)).flatMap(([clip, { text }]) => Object.entries(text).map(([lang, said]) => ({ clip, lang, said })));
const due = lines.filter(({ clip, lang, said }) => process.argv.includes("--force") || manifest[`${lang}/${clip}`] !== hash(said, lang));
console.log(`${lines.length} lines, ${due.length} to record`);

function hash(said, lang) {
  return createHash("sha256").update(`${VOICES[lang]}|${said}`).digest("hex").slice(0, 16);
}
const rupees = (text, lang) => [...new Set(readAmounts(text, lang).filter(({ value }) => value > 12).map(({ value }) => value))].sort((a, b) => a - b).join();
const problems = [];

async function record({ clip, lang, said }) {
  const { audios } = await call("/text-to-speech", {
    text: said, target_language_code: `${lang}-IN`, model: "bulbul:v4-flash", speaker: VOICES[lang], output_audio_codec: "mp3", speech_sample_rate: 24000,
  });
  const audio = Buffer.from(audios[0], "base64");
  await mkdir(`${OUT}/${lang}`, { recursive: true });
  await writeFile(`${OUT}/${lang}/${clip}.mp3`, audio);
  manifest[`${lang}/${clip}`] = hash(said, lang);

  const form = new FormData();
  form.append("file", new Blob([audio], { type: "audio/mpeg" }), "line.mp3");
  form.append("model", "saaras:v4");
  form.append("mode", "transcribe");
  form.append("language_code", `${lang}-IN`);
  const { transcript } = await call("/speech-to-text", form);
  if (rupees(said, lang) !== rupees(transcript, lang)) problems.push({ clip, lang, said, transcript });
}

const queue = [...due];
await Promise.all(Array.from({ length: 5 }, async () => { for (let line; (line = queue.shift()); ) await record(line); }));
await writeFile(`${OUT}/manifest.json`, `${JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2)}\n`);
await makeCues(serverFixtures, commonScripts, Object.keys(VOICES), OUT);
await vite.close();
console.log(problems.length ? "Check these by ear, the amounts came back different:" : "Every amount came back the same.");
for (const problem of problems) console.log(problem);

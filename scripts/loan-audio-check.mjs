// Run from the repo root. Only --spend can call Sarvam. Only fictional prompts from the fixed file are used.
// Results contain decisions and timings, never the speech recogniser's text, a key or a token.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { createServer } from "vite";

const input = readFileSync("tests/audio-audit/inputs.json");
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
assert.equal(digest(input), "2da413dca5af3bad200c4a7ca99b6cf349f87ad58b0b3b9f2a594f5d494cbe39");
const designed = JSON.parse(input);
const amounts = readFileSync("tests/audio-audit/amounts.json");
assert.equal(digest(amounts), "7c7386d55f14b1bbabc1a18d83b870df0ce9605738bdc5926989594f13b6b917");
const diagnostic = process.argv.includes("--amounts");
const cases = diagnostic ? JSON.parse(amounts) : designed;
const controls = ["en", "hi", "mr"].flatMap(lang => ["fee", "two", "three"].map(question =>
  ({ id: lang + "-" + question, lang, question, kind: "control" })));
const tasks = diagnostic ? cases.map(c => [c, "amount"]) : [
  ...cases.map(c => [c, "typed"]), ...cases.map(c => [c, "clean"]),
  ...cases.filter(c => c.phone).map(c => [c, "phone"]),
  ...controls.flatMap(c => [[c, "silence"], [c, "noise"]]),
];
const chars = cases.reduce((sum, c) => sum + c.text.length, 0);
console.log(cases.length, "designed replies,", chars, "characters,", tasks.filter(([, channel]) => channel !== "typed").length, "audio trials.");
if (process.argv[2] !== "--spend") {
  console.log("Dry run. Read docs/LOAN-AUDIO.md before using credits.");
  process.exit();
}
const root = process.argv[3];
const key = process.env.SARVAM_API_KEY;
const recover = process.argv.includes("--recover-busy");
assert(root && !root.startsWith("-") && key, "Supply a private output folder and a server key.");
const outsideRepo = path => !path.startsWith(process.cwd() + sep) && path !== process.cwd();
assert(outsideRepo(resolve(root)), "Keep the audio outside the repository.");
assert(process.argv.slice(4).every(flag => ["--amounts", "--recover-busy"].includes(flag)), "Unknown option.");
if (!recover) mkdirSync(root, { recursive: true, mode: 0o700 });
assert(outsideRepo(realpathSync(root)), "Keep the audio outside the repository.");
const marker = join(root, "design.sha256");
const design = digest(diagnostic ? amounts : input);
if (!existsSync(marker)) {
  assert(!recover && readdirSync(root).length === 0, "Use a fresh private directory.");
  writeFileSync(marker, design, { flag: "wx", mode: 0o600 });
}
assert.equal(readFileSync(marker, "utf8"), design, "This folder is for a different experiment.");
if (!diagnostic) execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
const wav = (id, condition) => join(root, condition, id + ".wav");
for (const folder of ["clean", "phone", "noise", "silence", "amount", "results"]) mkdirSync(join(root, folder), { recursive: true, mode: 0o700 });

// All eight voices differ from the recorded question voices. Never use a real participant's audio.
async function synthesize({ text, lang, voice, id }) {
  const path = wav(id, diagnostic ? "amount" : "clean");
  if (existsSync(path)) return;
  const result = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST", headers: { "api-subscription-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text, target_language_code: lang + "-IN", model: "bulbul:v4-flash",
      speaker: voice, output_audio_codec: "wav", speech_sample_rate: 24000 }), signal: AbortSignal.timeout(25000),
  });
  if (!result.ok) throw Error("Bulbul HTTP " + result.status);
  writeFileSync(path, Buffer.from((await result.json()).audios[0], "base64"), { flag: "wx", mode: 0o600 });
}

// Reproducible narrow-band stress test.
const convert = (args, data) => execFileSync("ffmpeg", ["-loglevel", "error", ...args, "pipe:1"], { input: data, stdio: ["pipe", "pipe", "ignore"] });
function challenge(id, condition) {
  const samples = condition === "phone"
    ? convert(["-i", "pipe:0", "-af", "highpass=f=300,lowpass=f=3400", "-ar", "8000", "-ac", "1", "-f", "s16le"], readFileSync(wav(id, "clean")))
    : Buffer.alloc(8000 * 2 * 3);
  let seed = Number.parseInt(digest(id).slice(0, 8), 16);
  const pcm = new Int16Array(samples.buffer, samples.byteOffset, samples.length / 2);
  const rms = Math.sqrt(pcm.reduce((s, n) => s + n * n, 0) / pcm.length);
  const noiseRms = condition === "noise" ? 500 : rms * 10 ** (-12 / 20);
  for (let i = 0; i < pcm.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const noise = (seed / 2 ** 32 - 0.5) * Math.sqrt(12) * noiseRms;
    pcm[i] = Math.max(-32768, Math.min(32767, Math.round(pcm[i] + noise)));
  }
  const bytes = convert(["-f", "s16le", "-ar", "8000", "-ac", "1", "-i", "pipe:0", "-ar", "16000", "-f", "wav"], samples);
  // ffmpeg writes unknown lengths to pipes. Finalise them for players and file uploads.
  bytes.writeUInt32LE(bytes.length - 8, 4);
  const size = bytes.indexOf("data") + 4;
  assert(size >= 44 && size + 4 < bytes.length);
  bytes.writeUInt32LE(bytes.length - size - 4, size);
  return bytes;
}

if (!recover) for (const c of cases) await synthesize(c);
let seconds = 0;
for (const [{ id }, condition] of tasks) {
  if (condition === "typed") continue;
  const path = wav(id, condition);
  if (!existsSync(path)) {
    assert(!recover && ["phone", "noise", "silence"].includes(condition), "The original WAV is missing.");
    writeFileSync(path, challenge(id, condition), { flag: "wx", mode: 0o600 });
  }
  const bytes = readFileSync(path);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.readUInt16LE(22), 1);
  assert.equal(bytes.readUInt16LE(34), 16);
  seconds += Math.ceil(bytes.length / bytes.readUInt32LE(28));
}
assert(seconds < 1450, "Unexpected audio duration. No transcription attempted.");
console.log("Estimated seconds for both Saaras modes before retries:", 2 * seconds);

const vite = await createServer({ configFile: false, logLevel: "error",
  resolve: { alias: { "@": process.cwd() + "/apps/yaani", "@yaani/core/server": process.cwd() + "/packages/core/src/server.ts", "@yaani/core": process.cwd() + "/packages/core/src/index.ts" } },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
const { newSession, respond } = await vite.ssrLoadModule("/apps/yaani/lib/engine.ts");
const { createSarvam, SarvamError } = await vite.ssrLoadModule("/apps/yaani/lib/sarvam.ts");
const { sampleDoc } = await vite.ssrLoadModule("/apps/yaani/lib/docs.ts");
const doc = sampleDoc("udaan-loan-v1");
const sarvam = createSarvam({ key });
const output = (id, condition, retry = false) => join(root, "results", id + "-" + condition + (retry ? "-retry" : "") + ".json");
const normalize = t => t.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");
let done = 0;
async function trial({ id, lang, question, text, after }, condition) {
  if (recover && JSON.parse(readFileSync(output(id, condition))).error !== "busy") return;
  const path = output(id, condition, recover);
  if (existsSync(path)) return;
  const step = question === "fee" ? "check1" : "check2";
  const retry = question === "three";
  let session = { ...newSession(doc, { id, receiptId: id, lang, now: 0, docId: "udaan-loan-v1", siteKey: "demo_loan", amountsOnly: false }),
    stepIndex: doc.fixture.steps.findIndex(s => s.id === step), version: retry ? "retry" : "first",
    counts: retry ? { [step]: { misses: 1, soft: 0, offerHelp: false, status: "open" } } : {} };
  if (after) {
    // A post-hoc diagnostic. Recreate a real request for just the amount before playing the short answer.
    const seed = designed.find(c => c.id === after && c.lang === lang && c.question === question);
    session = await respond(doc, session, { type: "said", spoken: false, english: null, original: seed.text }, sarvam, true, 1);
    assert.equal(session.shown.verdict, "unclear");
    assert(session.shown.feedback.includes("just_amount") && !session.amountsOnly);
  }
  const spoken = condition !== "typed";
  const data = spoken ? readFileSync(wav(id, condition)) : null;
  const row = { id, condition };
  if (data) row.fileHash = digest(data);
  if (recover) assert.equal(row.fileHash, JSON.parse(readFileSync(output(id, condition))).fileHash);
  const start = performance.now();
  try {
    const heard = spoken ? await sarvam.transcribe(new Blob([data], { type: "audio/wav" }), lang) : { original: text, english: null };
    if (spoken) row.empty = heard.original.trim().length === 0;
    if (spoken && text) row.sameWords = normalize(heard.original) === normalize(text);
    const judge = async request => {
      row.prism = "failed";
      const response = await sarvam.judge(request);
      row.prism = "ok";
      return response;
    };
    const next = await respond(doc, session, { type: "said", original: heard.original, english: lang === "en" ? null : heard.english, spoken }, { judge }, true, 2);
    assert.notEqual(next, "bad_request");
    row.verdict = next.pending ? "confirm" : next.shown.verdict ?? "repeat";
    row.accepted = next.counts[step]?.status === "passed";
    assert.equal(row.accepted, row.verdict === "correct");
  } catch (error) {
    if (!(error instanceof SarvamError) || ["wrong_key", "no_key", "no_credits"].includes(error.code)) throw error;
    row.error = error.code;
  }
  row.ms = Math.round(performance.now() - start);
  writeFileSync(path, JSON.stringify(row), { flag: "wx", mode: 0o600 });
  if (++done % 20 === 0) console.log(done, "new trials");
  if (row.error === "busy") {
    console.log("Provider busy. Backing off for a minute.");
    await wait(61000);
  } else if (spoken) await wait(Math.max(0, 850 - row.ms));
}
try {
  for (const [c, condition] of tasks) await trial(c, condition);
  const rows = tasks.map(([{ id }, condition]) => {
    const first = JSON.parse(readFileSync(output(id, condition)));
    assert.equal(first.id, id);
    assert.equal(first.condition, condition);
    if (condition !== "typed") assert.equal(first.fileHash, digest(readFileSync(wav(id, condition))));
    const second = output(id, condition, true);
    if (existsSync(second)) {
      assert.equal(first.error, "busy");
      first.recovery = JSON.parse(readFileSync(second));
      assert.equal(first.fileHash, first.recovery.fileHash);
    }
    return first;
  });
  writeFileSync(join(root, "results.json"), "[\n" + rows.map(r => "  " + JSON.stringify(r)).join(",\n") + "\n]\n", { mode: 0o600 });
  console.log(rows.length, "trials,", rows.filter(r => r.error).length, "initial errors,", rows.filter(r => (r.recovery ?? r).error).length, "unresolved");
} finally {
  await vite.close();
}

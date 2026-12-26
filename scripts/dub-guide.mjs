// Dubs the homepage guide into Hindi and Marathi with Sarvam Content Studio's dubbing, keeping the speaker's own voice.
// We ran one job, on 26 December 2026. dubbing/README.md says what we kept and what we didn't.
//
//   node --env-file=.env scripts/dub-guide.mjs <narration.wav> <folder>          says the length and the price, and spends nothing
//   node --env-file=.env scripts/dub-guide.mjs <narration.wav> <folder> --spend  runs the job and saves the audio and subtitles
//
// The job's number is saved before the job starts. With a saved number the script only waits and downloads, so running it
// again never pays twice.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const BASE = "https://api.sarvam.ai/dubbing";
const LANGS = ["hi-IN", "mr-IN"];
const RUPEES_A_MINUTE = 40;
const MAX_SECONDS = 40;
const WAIT_MS = 12_000;
const TRIES = 50;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function secondsOf(wav) {
  if (wav.length < 44 || wav.toString("latin1", 0, 4) !== "RIFF" || wav.toString("latin1", 8, 12) !== "WAVE") throw new Error("This isn't a WAV file.");
  return (wav.length - 44) / wav.readUInt32LE(28);
}
export const priceOf = (seconds) => (seconds / 60) * RUPEES_A_MINUTE * LANGS.length;

/** Gives the finished files: `{ name, data }` for the audio and the subtitles in each language. */
export async function dub({ audio, job: saved, saveJob, key, fetch: send = fetch, wait = sleep }) {
  async function call(method, path, body) {
    const response = await send(BASE + path, {
      method, headers: { "api-subscription-key": key, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new Error(`Sarvam dubbing answered ${response.status}.`);
    return (await response.json()).data;
  }

  let job = saved;
  if (!job) {
    if (secondsOf(audio) > MAX_SECONDS) throw new Error(`The narration is longer than ${MAX_SECONDS} seconds.`);
    const made = await call("POST", "/jobs", {
      src_lang: "en-IN", target_langs: LANGS, export_options: ["audio", "srt"], voice_cloning: true, num_speakers: 1, register: "common-indic", editor_flow: false, job_name: "yaani-guide",
    });
    job = { id: made.job_id, started: false };
    saveJob(job);
    // The upload goes to a storage address that carries its own permission, so our key stays out of it.
    const upload = await send(made.upload_url, { method: "PUT", headers: { "content-type": "audio/wav", "x-ms-blob-type": "BlockBlob" }, body: audio });
    if (!upload.ok) throw new Error(`The upload answered ${upload.status}.`);
    job = { ...job, started: true };
    saveJob(job);
    await call("POST", `/jobs/${job.id}/start`, {});
  }
  if (!job.started) throw new Error("The saved job never started. Delete job.json to begin again.");

  for (let tries = 0; tries < TRIES; tries++) {
    const { status } = await call("GET", `/jobs/${job.id}/live-status`);
    if (status === "failed" || status === "partial_failure") throw new Error(`The dubbing job ended as "${status}".`);
    if (status === "completed") {
      const { exports } = await call("GET", `/jobs/${job.id}/export-status`);
      const ready = exports.filter((file) => file.status === "completed" && file.download_url);
      if (ready.length === exports.length) {
        return Promise.all(ready.map(async ({ target_language, export_type, download_url }) => {
          const file = await send(download_url);
          if (!file.ok) throw new Error(`A download answered ${file.status}.`);
          return { name: `${target_language}.${export_type === "srt" ? "srt" : "wav"}`, data: Buffer.from(await file.arrayBuffer()) };
        }));
      }
    }
    await wait(WAIT_MS);
  }
  throw new Error("The job isn't finished yet. Run this again to keep waiting.");
}

if (import.meta.main) {
  const [, , narration, folder, spend] = process.argv;
  if (!narration || !folder) throw new Error("Give the narration and a folder for the results.");
  const audio = readFileSync(narration);
  const jobFile = join(folder, "job.json");
  const job = existsSync(jobFile) ? JSON.parse(readFileSync(jobFile, "utf8")) : null;
  const seconds = secondsOf(audio);
  if (!job && spend !== "--spend") {
    console.log(`${seconds.toFixed(1)} seconds into ${LANGS.length} languages costs about ₹${priceOf(seconds).toFixed(0)}. Add --spend to run it.`);
  } else {
    mkdirSync(folder, { recursive: true });
    const files = await dub({ audio, job, key: process.env.SARVAM_API_KEY, saveJob: (next) => writeFileSync(jobFile, JSON.stringify(next)) });
    for (const { name, data } of files) writeFileSync(join(folder, name), data);
    console.log(`Saved ${files.map(({ name }) => name).join(", ")} in ${folder}.`);
  }
}

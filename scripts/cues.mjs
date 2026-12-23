// Works out when the pen should move during each recording, and how loud the voice is, so its mouth can follow.
// Needs ffmpeg. Run by make-audio.mjs, or alone after changing where the pen points: node scripts/cues.mjs
import { execFile } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { promisify } from "node:util";

const RATE = 8000;
/** Loudness values a second. */
const FRAMES = 12;
const run = promisify(execFile);

/** Roughly how long a piece of text takes to say, in letters. "₹5,258" is "five thousand two hundred and fifty eight rupees", and "₹80,000" is much shorter. */
const effort = (text) =>
  [...text.matchAll(/₹?\d[\d,]*|\p{L}|\p{M}|./gsu)].reduce((sum, [c]) => {
    if (/\d/.test(c)) return sum + (c[0] === "₹" ? 10 : 4) + 7 * c.replace(/[₹0,]/g, "").length;
    return sum + (/\p{L}/u.test(c) ? 1 : /\p{M}/u.test(c) ? 0.6 : 0.3);
  }, 0);

export async function makeCues(fixtures, common, langs, out) {
  const cues = {};
  const jobs = [[{}, common], ...Object.values(fixtures).map(({ pointers, scripts }) => [pointers, scripts])]
    .flatMap(([pointers, scripts]) => Object.entries(scripts).flatMap(([clip, { text }]) => langs.map((lang) => ({ clip, lang, text: text[lang], points: pointers[clip] ?? [] }))));
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let job; (job = jobs.shift()); ) cues[`${job.lang}/${job.clip}`] = await cue(job, `${out}/${job.lang}/${job.clip}.mp3`);
  }));
  await writeFile(`${out}/cues.json`, `{\n${Object.keys(cues).sort().map((key) => `  ${JSON.stringify(key)}: ${JSON.stringify(cues[key])}`).join(",\n")}\n}\n`);
}

/** An amount starts at its ₹ sign. */
function startOf(text, words) {
  const i = text.indexOf(words);
  return text[i - 1] === "₹" ? i - 1 : i;
}

async function cue({ text, lang, points }, file) {
  const { stdout } = await run("ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", String(RATE), "-f", "s16le", "-"], { encoding: "buffer", maxBuffer: 1 << 25 });
  const samples = new Int16Array(stdout.buffer, stdout.byteOffset, stdout.length >> 1);
  const loudness = (from, to) => {
    let sum = 0;
    for (let i = from; i < to; i++) sum += samples[i] ** 2;
    return Math.sqrt(sum / Math.max(1, to - from));
  };
  const step = Math.round(RATE / FRAMES);
  const levels = Array.from({ length: Math.ceil(samples.length / step) }, (_, i) => loudness(i * step, Math.min(samples.length, (i + 1) * step)));
  const peak = Math.max(...levels);
  // Letters, not digits, so a test that looks for leaked amounts can trust every digit it finds.
  const mouth = levels.map((level) => "abcdefghij"[Math.min(9, Math.round((level / peak) * 11))]).join("");

  // Pauses, from 10 ms slices.
  const slice = RATE / 100;
  const quiet = Array.from({ length: Math.floor(samples.length / slice) }, (_, i) => loudness(i * slice, (i + 1) * slice) < peak * 0.045);
  const pauses = [];
  for (let i = 0, from = -1; i <= quiet.length; i++) {
    if (quiet[i] && from < 0) from = i;
    if (!quiet[i] && from >= 0) {
      if (i - from >= 9) pauses.push({ from: from / 100, to: i / 100 });
      from = -1;
    }
  }
  const length = samples.length / RATE;
  const start = pauses[0]?.from === 0 ? pauses[0].to : 0;
  const end = pauses.at(-1)?.to >= length - 0.05 ? pauses.at(-1).from : length;
  const inner = pauses.filter(({ from, to }) => from > start && to < end);

  // Each sentence break takes the longest pause near the place we expect it.
  const total = effort(text);
  const at = (offset) => start + ((end - start) * effort(text.slice(0, offset))) / total;
  const marks = [{ offset: 0, before: start, after: start }];
  for (const { index } of text.matchAll(/[.।?!](?=\s)/g)) {
    const expected = at(index);
    const best = inner.filter(({ from }) => from > marks.at(-1).after && Math.abs(from - expected) < 1.6).sort((a, b) => b.to - b.from - Math.abs(b.from - expected) * 0.08 - (a.to - a.from - Math.abs(a.from - expected) * 0.08))[0];
    if (best) marks.push({ offset: index + 1, before: best.from, after: best.to });
  }
  marks.push({ offset: text.length, before: end, after: end });
  const time = (offset) => {
    const i = marks.findLastIndex((mark) => mark.offset <= offset);
    if (i === marks.length - 1) return end;
    const [from, to] = [marks[i], marks[i + 1]];
    return from.after + ((to.before - from.after) * effort(text.slice(from.offset, offset))) / effort(text.slice(from.offset, to.offset));
  };
  const starts = points.map(({ at }) => Math.round(time(startOf(text, typeof at === "string" ? at : at[lang])) * 100) / 100);
  return { mouth, ...(starts.length && { at: starts }) };
}

if (process.argv[1] === import.meta.filename) {
  const { createServer } = await import("vite");
  const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, logLevel: "error" });
  const { commonScripts, serverFixtures } = await vite.ssrLoadModule("/packages/core/src/server.ts");
  const { LANGS } = await vite.ssrLoadModule("/packages/core/src/index.ts");
  await makeCues(serverFixtures, commonScripts, LANGS, "apps/yaani/audio");
  await vite.close();
}

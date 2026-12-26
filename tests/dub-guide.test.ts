import { expect, test, vi } from "vitest";
// @ts-expect-error A plain script, without types.
import { dub, priceOf, secondsOf } from "../scripts/dub-guide.mjs";

/** A silent recording, 24,000 samples a second and two bytes each. */
function recording(seconds: number): Buffer {
  const wav = Buffer.alloc(44 + seconds * 48_000);
  wav.write("RIFF", 0, "latin1");
  wav.write("WAVE", 8, "latin1");
  wav.writeUInt32LE(48_000, 28);
  return wav;
}
const reply = (data: unknown) => Response.json({ data });
const FILES = ["hi-IN", "mr-IN"].flatMap((target_language) => ["audio", "srt"].map((export_type) => ({ target_language, export_type, status: "completed", download_url: `https://files.example/${target_language}.${export_type}` })));

/** Stands in for Sarvam. It says "running" once before the job is done. */
function sarvam(answers: Record<string, () => Response> = {}) {
  let asked = 0;
  return vi.fn(async (url: string, init?: RequestInit) => {
    const path = url.replace("https://api.sarvam.ai/dubbing", "");
    if (answers[path]) return answers[path]();
    if (path === "/jobs") return reply({ job_id: "job-1", upload_url: "https://storage.example/upload" });
    if (path.endsWith("/live-status")) return reply({ status: asked++ === 0 ? "running" : "completed" });
    if (path.endsWith("/export-status")) return reply({ exports: FILES });
    if (init?.method === "PUT" || path.endsWith("/start")) return reply({});
    return new Response("a file");
  });
}
const run = (fetch: ReturnType<typeof sarvam>, more: object = {}) => {
  const saved: unknown[] = [];
  return { saved, files: dub({ audio: recording(2), job: null, key: "test-key", fetch, wait: async () => {}, saveJob: (job: unknown) => saved.push(job), ...more }) as Promise<{ name: string; data: Buffer }[]> };
};
const calls = (fetch: ReturnType<typeof sarvam>) => fetch.mock.calls.map(([url, init]) => `${init?.method ?? "GET"} ${url}`);

test("the length and the price are worked out before anything is spent", () => {
  expect(secondsOf(recording(30))).toBe(30);
  expect(priceOf(30)).toBe(40);
  expect(() => secondsOf(Buffer.from("not a recording"))).toThrow("isn't a WAV file");
});

test("one job gives the audio and subtitles in both languages", async () => {
  const fetch = sarvam();
  const { files, saved } = run(fetch);
  expect((await files).map(({ name }) => name)).toEqual(["hi-IN.wav", "hi-IN.srt", "mr-IN.wav", "mr-IN.srt"]);
  // The number is saved before the upload, and again before the job starts.
  expect(saved).toEqual([{ id: "job-1", started: false }, { id: "job-1", started: true }]);
  expect(calls(fetch).filter((call) => call.endsWith("/start"))).toHaveLength(1);
});

test("a saved job is waited for and never paid for again", async () => {
  const fetch = sarvam();
  await run(fetch, { job: { id: "job-1", started: true } }).files;
  expect(calls(fetch).filter((call) => call.startsWith("POST") || call.startsWith("PUT"))).toEqual([]);
});

test("the key goes only to Sarvam", async () => {
  const fetch = sarvam();
  await run(fetch).files;
  for (const [url, init] of fetch.mock.calls) expect(JSON.stringify(init?.headers ?? {}).includes("test-key")).toBe(url.startsWith("https://api.sarvam.ai/"));
});

test("a long recording, a failed job and a job that never started all stop", async () => {
  const fetch = sarvam();
  await expect(run(fetch, { audio: recording(41) }).files).rejects.toThrow("longer than 40 seconds");
  expect(fetch).not.toHaveBeenCalled();
  await expect(run(sarvam({ "/jobs/job-1/live-status": () => reply({ status: "failed" }) })).files).rejects.toThrow('ended as "failed"');
  await expect(run(sarvam({ "/jobs": () => new Response("no", { status: 402 }) })).files).rejects.toThrow("answered 402");
  await expect(run(sarvam(), { job: { id: "job-1", started: false } }).files).rejects.toThrow("never started");
});

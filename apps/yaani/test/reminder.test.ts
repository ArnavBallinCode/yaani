import { expect, test, vi } from "vitest";
import { POST } from "@/app/api/v1/reminder/route";
import { feeMatches, makeReminder, reminderLines } from "@/lib/reminder";
import { createSarvam } from "@/lib/sarvam";
import { memoryStore } from "@/lib/store";
import { ownOrigins } from "@/lib/sites";

function sample(seconds = 7, quiet = false) {
  const pcm = new ArrayBuffer(44 + 32000 * seconds);
  const view = new DataView(pcm);
  const b = Buffer.from(pcm);
  b.write("RIFF"); b.write("WAVEfmt ", 8); b.write("data", 36);
  for (const [offset, n] of [[4, pcm.byteLength - 8], [16, 16], [24, 16000], [28, 32000], [40, pcm.byteLength - 44]] as const)
    view.setUint32(offset, n, true);
  for (const [offset, n] of [[20, 1], [22, 1], [32, 2], [34, 16]] as const) view.setUint16(offset, n, true);
  if (!quiet) for (let i = 44; i < pcm.byteLength; i += 2) view.setInt16(i, (i % 8000) * Math.sin(i), true);
  return new Blob([pcm], { type: "audio/wav" });
}

function setup() {
  const form = new FormData();
  form.set("audio", sample(), "take.wav");
  form.set("lang", "en");
  form.set("consent", "own-voice-once");
  const generated = sample(3);
  const reminder = vi.fn(async (_audio: Blob, transcript: string) => ({ speech: generated, transcript }));
  const deps = { db: memoryStore(), sarvam: { ...createSarvam({}), reminder }, now: () => 1000 };
  return { form, deps, generated, reminder };
}

test.each(["en", "hi", "mr"] as const)("the only permitted reminder uses the fixture fee in %s", async lang => {
  const { form, deps, reminder, generated } = setup();
  form.set("lang", lang);
  expect(feeMatches(reminderLines[lang], lang)).toBe(true);
  expect(await makeReminder(deps, form)).toBe(generated);
  expect(reminder).toHaveBeenCalledWith(form.get("audio"), reminderLines[lang], lang);
});

test.each([
  ["en", "A processing fee of three thousand six hundred rupees"],
  ["hi", "तीन हज़ार छह सौ रुपये की फीस काटी जाएगी"],
  ["mr", "तीन हजार सहाशे रुपये फी कापली जाईल"],
] as const)("accepts the fee spoken in words in %s", (lang, text) => {
  expect(feeMatches(text, lang)).toBe(true);
});

test.each(["", "fee of 360", "fee of ₹36,000", "fee of 3600%", "fee of ₹3,600 plus 500", "fee of three hundred rupees",
  "I receive ₹3,600", "the ₹3,600 fee is waived", "₹3,600 की फीस नहीं काटी जाएगी", "₹3,600 फी कापली जाणार नाही",
])("withholds missing, changed or contradictory fees (%s)", async transcript => {
  const { form, deps, generated, reminder } = setup();
  reminder.mockResolvedValue({ speech: generated, transcript });
  await expect(makeReminder(deps, form)).rejects.toMatchObject({ status: 503 });
});

test.each(["permission", "custom", "language", "multiple", "short", "long", "quiet", "type"])("rejects %s before sending a clip", async problem => {
  const { form, deps, reminder } = setup();
  if (problem === "permission") form.delete("consent");
  if (problem === "custom") form.set("text", "Say something else");
  if (problem === "language") form.set("lang", "fr");
  if (problem === "multiple") form.append("lang", "en");
  if (problem === "short") form.set("audio", sample(4));
  if (problem === "long") form.set("audio", sample(16));
  if (problem === "quiet") form.set("audio", sample(8, true));
  if (problem === "type") form.set("audio", new Blob([sample()], { type: "text/plain" }));
  await expect(makeReminder(deps, form)).rejects.toMatchObject({ status: problem === "permission" ? 403 : 400 });
  expect(reminder).not.toHaveBeenCalled();
});

test("asks only for a one-off clone with checks on and caching off", async () => {
  const wav = await sample(3).arrayBuffer();
  const send = vi.fn(async (url: RequestInfo | URL, _init?: RequestInit) => String(url).endsWith("/voices/clone")
    ? Response.json({ audio_b64: Buffer.from(wav).toString("base64") })
    : Response.json({ transcript: reminderLines.hi }));
  const sarvam = createSarvam({ key: "test", fetch: send });
  const { speech, transcript } = await sarvam.reminder!(sample(), reminderLines.hi, "hi");
  expect(await speech.arrayBuffer()).toEqual(wav);
  expect(transcript).toBe(reminderLines.hi);
  expect(send).toHaveBeenCalledTimes(2);
  const [check, verify] = send.mock.calls[1]!;
  expect(check).toBe("https://api.sarvam.ai/speech-to-text");
  const audio = (verify!.body as FormData).get("file") as File;
  expect(await audio.arrayBuffer()).toEqual(wav);
  expect(verify!.redirect).toBe("error");
  const [url, options] = send.mock.calls[0]!;
  expect(url).toBe("https://api.sarvam.ai/voices/clone");
  const form = options!.body as FormData;
  expect(form.get("ref_audio")).toBeInstanceOf(Blob);
  expect(form.get("text")).toBe(reminderLines.hi);
  expect(form.get("language_code")).toBe("hi-IN");
  expect(form.get("enable_qc")).toBe("true");
  expect(form.get("enable_cached_responses")).toBe("false");
  expect(form.has("voice_id")).toBe(false);
});

test("the generated voice cannot switch to the secondary account during verification", async () => {
  const audio_b64 = Buffer.from(await sample(3).arrayBuffer()).toString("base64");
  const send = vi.fn().mockResolvedValueOnce(Response.json({ audio_b64 })).mockResolvedValue(Response.json({}, { status: 402 }));
  const sarvam = createSarvam({ key: "test", secondaryKey: "test2", fetch: send });
  await expect(sarvam.reminder!(sample(), reminderLines.en, "en")).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(2);
});

test.each([200, 402, 429, 503])("bad clone response (%i) never retries a private sample", async status => {
  const send = vi.fn(async () => Response.json({ audio_b64: "invalid" }, { status }));
  const sarvam = createSarvam({ key: "test", secondaryKey: "test2", fetch: send });
  await expect(sarvam.reminder!(sample(), reminderLines.en, "en")).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(1);
});

test("recognises the public origin behind a proxy and rejects cross-site or oversized uploads", async () => {
  const url = "http://localhost:3000/api/v1/reminder";
  for (const [origin, site, status] of [["https://example.org", "same-origin", 403], [ownOrigins[0]!, "cross-site", 403],
    [ownOrigins[0]!, "same-origin", 413]] as const) {
    const response = await POST(new Request(url, { method: "POST", headers: {
      origin, "sec-fetch-site": site, "content-length": "500000", "content-type": "multipart/form-data", "x-forwarded-for": "reminder-test",
    } }));
    expect(response.status).toBe(status);
  }
});

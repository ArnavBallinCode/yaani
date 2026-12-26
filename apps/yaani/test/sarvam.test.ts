import { expect, test } from "vitest";
import { createSarvam } from "@/lib/sarvam";

const answers = Object.fromEntries(["yes", "no", "reason_match"].map((label) => [label, { noul: 0.5 }]));
function fake(...statuses: (number | [number, string])[]) {
  const sent: { url: string; body: unknown }[] = [];
  const send = (async (url: string, init: RequestInit) => {
    sent.push({ url, body: init.body });
    const next = statuses.shift() ?? 200;
    const [status, body] = Array.isArray(next) ? next : [next, JSON.stringify({ answers, transcript: " hello " })];
    return new Response(body, { status });
  }) as unknown as typeof fetch;
  return { sent, sarvam: createSarvam({ key: "k", fetch: send, wait: async () => {} }) };
}
const input = { question: "Q", answer: "A", rubric: "R" };

test("a busy or broken server is tried again, up to three times", async () => {
  const ok = fake(503, 429);
  expect(await ok.sarvam.judge(input)).toEqual({ yes: 0.5, no: 0.5, reason_match: 0.5 });
  expect(ok.sent).toHaveLength(3);
  const bad = fake(500, 502, 503, 200);
  await expect(bad.sarvam.judge(input)).rejects.toMatchObject({ code: "failed" });
  expect(bad.sent).toHaveLength(3);
});

test.each([[403, "wrong_key"], [402, "no_credits"], [422, "failed"], [[429, "seat_budget_exhausted_error"], "busy"]] as const)("%j is not tried again", async (status, code) => {
  const { sarvam, sent } = fake(status as number);
  await expect(sarvam.judge(input)).rejects.toMatchObject({ code });
  expect(sent).toHaveLength(1);
});

test("an unreadable reply is asked for once more, then it is a failure and never an empty answer", async () => {
  const says = (content: string): [number, string] => [200, JSON.stringify({ choices: [{ message: { content } }] })];
  const ok = fake(says("Sorry"), says('Here it is: {"points":[]}'));
  expect(await ok.sarvam.chat("s", "u")).toEqual({ points: [] });
  const bad = fake(says('{"points":['), says(""), says("{}"));
  await expect(bad.sarvam.chat("s", "u")).rejects.toMatchObject({ code: "failed" });
  expect(bad.sent).toHaveLength(2);
});

test("no key fails without a call", async () => {
  await expect(createSarvam({}).judge(input)).rejects.toMatchObject({ code: "no_key" });
});

test("audio is heard twice: as spoken and in English", async () => {
  const { sarvam, sent } = fake();
  expect(await sarvam.transcribe(new Blob(["a"], { type: "audio/mp4" }), "hi")).toEqual({ original: "hello", english: "hello" });
  expect(sent.map(({ body }) => (body as FormData).get("mode")).sort()).toEqual(["transcribe", "translate"]);
});

test("a question can be in any language, and a language that Sarvam only guesses is left out", async () => {
  const says = (sure: number | null, code: string | null = "ta-IN"): [number, string] => [200, JSON.stringify({ transcript: " வணக்கம் ", language_code: code, language_probability: sure })];
  const { sarvam, sent } = fake(says(0.9), says(0.2), says(null), says(null, null));
  const audio = new Blob(["x"], { type: "audio/webm" });
  expect(await sarvam.hear(audio)).toEqual({ text: "வணக்கம்", code: "ta-IN" });
  expect((sent[0]!.body as FormData).get("language_code")).toBe("unknown");
  expect((await sarvam.hear(audio)).code).toBeNull();
  expect((await sarvam.hear(audio)).code).toBe("ta-IN");
  expect((await sarvam.hear(audio)).code).toBeNull();
});

test("a promise is dictated in one call, with what was heard kept beside the clean text", async () => {
  const sent: { url: string; body: FormData }[] = [];
  const send = (async (url: string, init: RequestInit) => (sent.push({ url, body: init.body as FormData }), Response.json({ transcript: " um he said, he said 5 years ", text: " He said 5 years. ", degraded: null }))) as unknown as typeof fetch;
  expect(await createSarvam({ key: "k", fetch: send }).dictate(new Blob(["a"], { type: "audio/webm" }), "mr")).toEqual({ heard: "um he said, he said 5 years", clean: "He said 5 years." });
  expect(sent.map(({ url }) => url)).toEqual(["https://api.sarvam.ai/v2/dictate"]);
  expect(sent[0]!.body.get("language_code")).toBe("mr-IN");
  expect(JSON.parse(String(sent[0]!.body.get("context")))).toEqual({ text: expect.any(String) });
});

test("a dictation without its text is a failure", async () => {
  await expect(fake().sarvam.dictate(new Blob(["a"]), "en")).rejects.toMatchObject({ code: "failed" });
});

test("another model reads only when it is named", async () => {
  const reply: [number, string] = [200, JSON.stringify({ choices: [{ message: { content: "{}" } }] })];
  const { sarvam, sent } = fake(reply, reply);
  await sarvam.chat("s", "u");
  await sarvam.chat("s", "u", "gemma4");
  expect(sent.map(({ body }) => JSON.parse(String(body)).model)).toEqual(["sarvam-105b-conversations", "gemma4"]);
});

test("a photo is sent once, then waited for, and its blocks come back in reading order", async () => {
  const block = (text: string, reading_order: number, layout_tag = "paragraph") => ({ text, reading_order, layout_tag });
  const replies = [
    { job_id: "a-1" }, { status: "pending" }, { status: "completed" },
    { documents: [{ pages: [{ page_num: 2, blocks: [block("Last.", 1)] }, { page_num: 1, blocks: [block("Second  line.", 2), block("First.", 1), block("Page 1 of 2", 3, "page-footer"), block("<table><tr><td>Fee</td><td>Rs. 500</td></tr></table>", 4, "table")] }] }] },
  ];
  const sent: [string, string | undefined][] = [];
  const send = (async (url: string, init: RequestInit) => (sent.push([url.split("/job/")[1]!, init.method]), Response.json(replies.shift()))) as unknown as typeof fetch;
  const text = await createSarvam({ key: "k", fetch: send, wait: async () => {} }).read(new Blob(["x"]), "paper.jpg");
  expect(text.split("\n").map((line) => line.replace(/ +/g, " ").trim())).toEqual(["First.", "Second line.", "Fee Rs. 500", "Last."]);
  expect(sent).toEqual([["parse", "POST"], ["a-1/status", "GET"], ["a-1/status", "GET"], ["a-1/results", "GET"]]);
});

test.each([[{ status: "failed" }, "failed"], [{ status: "pending" }, "timeout"]])("a photo that ends as %j is an error", async (status, code) => {
  const send = (async (url: string) => Response.json(url.endsWith("parse") ? { job_id: "a" } : status)) as unknown as typeof fetch;
  await expect(createSarvam({ key: "k", fetch: send, wait: async () => {} }).read(new Blob(["x"]), "a.png")).rejects.toMatchObject({ code });
});

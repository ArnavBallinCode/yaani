import { expect, test, vi } from "vitest";
import { POST as speak } from "@/app/api/v1/summary/speech/route";
import { deps } from "@/lib/http";
import { createSarvam } from "@/lib/sarvam";
import { line } from "@/lib/summary";

const answers = Object.fromEntries(["yes", "no", "reason_match"].map((label) => [label, { noul: 0.5 }]));
function fake(...statuses: (number | [number, string])[]) {
  const sent: { url: string; body: unknown; key: string | null }[] = [];
  const send = (async (url: string, init: RequestInit) => {
    sent.push({ url, body: init.body, key: new Headers(init.headers).get("api-subscription-key") });
    const next = statuses.shift() ?? 200;
    const [status, body] = Array.isArray(next) ? next : [next, JSON.stringify({ answers, transcript: " hello " })];
    return new Response(body, { status });
  }) as unknown as typeof fetch;
  return { sent, send, sarvam: createSarvam({ key: "k", fetch: send, wait: async () => {} }) };
}
const input = { question: "Q", answer: "A", rubric: "R" };

test("a 402 switches the rest of this request to backup and the next request starts on primary", async () => {
  const { sent, send } = fake(402, 200, 200, 200);
  vi.stubEnv("SARVAM_API_KEY", "primary");
  vi.stubEnv("SARVAM_API_KEY_SECONDARY", "backup");
  vi.stubGlobal("fetch", send);
  try {
    const { sarvam } = deps();
    expect(await sarvam.judge(input)).toEqual({ yes: 0.5, no: 0.5, reason_match: 0.5 });
    await sarvam.judge(input);
    await deps().sarvam.judge(input);
    expect(sent.map(r => r.key)).toEqual(["primary", "backup", "backup", "primary"]);
    expect(sent[1]?.body).toBe(sent[0]?.body);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test.each(["", "  ", "k", " k ", "backup"])("no loop when both balances are empty or the backup is unusable (%j)", async secondaryKey => {
  const { sent, send } = fake(402, 402);
  await expect(createSarvam({ key: "k", secondaryKey, fetch: send }).judge(input)).rejects.toMatchObject({ code: "no_credits" });
  expect(sent.map(r => r.key)).toEqual(secondaryKey === "backup" ? ["k", "backup"] : ["k"]);
});

test("rate limits, server errors and authorization failures never switch accounts", async () => {
  const { sent, send } = fake(429, 503, 403, 401, [429, "seat_budget_exhausted_error"]);
  const sarvam = createSarvam({ key: "k", secondaryKey: "backup", fetch: send, wait: async () => {} });
  for (const code of ["wrong_key", "wrong_key", "busy"]) await expect(sarvam.judge(input)).rejects.toMatchObject({ code });
  expect(sent.map(r => r.key)).toEqual(["k", "k", "k", "k", "k"]);
});

test("a timeout never sends a possibly accepted operation to the other account", async () => {
  const send = vi.fn<typeof fetch>().mockRejectedValue(new DOMException("timeout", "TimeoutError"));
  await expect(createSarvam({ key: "k", secondaryKey: "backup", fetch: send }).judge(input)).rejects.toMatchObject({ code: "timeout" });
  expect(send).toHaveBeenCalledTimes(1);
});

test("signed speech still plays on backup and returns the usual failure when both balances are empty", async () => {
  const { sent, send } = fake(402, [200, '{"audios":["AQID"]}'], 402, 402);
  vi.stubEnv("SARVAM_API_KEY", "primary");
  vi.stubEnv("SARVAM_API_KEY_SECONDARY", "backup");
  vi.stubGlobal("fetch", send);
  try {
    const body = JSON.stringify({ lang: "en", ...line("en", "Fee", "A fee applies.") });
    const play = () => speak(new Request("https://yaani.test/api/v1/summary/speech", { method: "POST", body }));
    const audio = await play();
    expect(audio.headers.get("content-type")).toBe("audio/mpeg");
    expect(new Uint8Array(await audio.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    const error = await play();
    expect(error.status).toBe(503);
    expect(await error.json()).toEqual({ error: "voice_unavailable" });
    expect(sent.map(r => r.key)).toEqual(["primary", "backup", "primary", "backup"]);
  } finally {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  }
});

test("parallel speech requests each replay their own upload on a 402", async () => {
  const { sent, send } = fake(402, 402);
  const sarvam = createSarvam({ key: "k", secondaryKey: "backup", fetch: send });
  expect(await sarvam.transcribe(new Blob(["a"]), "hi")).toEqual({ original: "hello", english: "hello" });
  expect(sent.map(r => r.key)).toEqual(["k", "k", "backup", "backup"]);
  for (const mode of ["transcribe", "translate"]) {
    const forms = sent.map(r => r.body as FormData).filter(f => f.get("mode") === mode);
    expect(forms).toHaveLength(2);
    expect(forms[1]).not.toBe(forms[0]);
    expect(await (forms[1]!.get("file") as Blob).text()).toBe("a");
  }
});

test("a document submitted on backup stays on that account for status and results", async () => {
  const { sent, send } = fake(402, [200, '{"job_id":"a"}'], [200, '{"status":"completed"}'], [200, '{"documents":[]}']);
  const sarvam = createSarvam({ key: "k", secondaryKey: "backup", fetch: send, wait: async () => {} });
  expect(await sarvam.read(new Blob(["x"]), "paper.jpg")).toBe("");
  expect(sent.map(r => r.key)).toEqual(["k", "backup", "backup", "backup"]);
});

test("a credit error while polling never sends the job ID to another account", async () => {
  const { sent, send } = fake([200, '{"job_id":"a"}'], 402);
  const sarvam = createSarvam({ key: "k", secondaryKey: "backup", fetch: send, wait: async () => {} });
  await expect(sarvam.read(new Blob(["x"]), "paper.jpg")).rejects.toMatchObject({ code: "no_credits" });
  expect(sent.map(r => r.key)).toEqual(["k", "k"]);
});

test("a switch during a pending upload leaves its status and results with the original account", async () => {
  const { sent, send } = fake([200, '{"job_id":"a"}'], 402, 200, [200, '{"status":"completed"}'], [200, '{"documents":[]}']);
  const sarvam = createSarvam({
    key: "k", secondaryKey: "backup", fetch: send,
    wait: async () => { await sarvam.judge(input); },
  });
  await sarvam.read(new Blob(["x"]), "paper.jpg");
  expect(sent.map(r => r.key)).toEqual(["k", "k", "backup", "k", "k"]);
});

test("a busy or broken server is tried again, up to three times", async () => {
  const ok = fake(503, 429);
  expect(await ok.sarvam.judge(input)).toEqual({ yes: 0.5, no: 0.5, reason_match: 0.5 });
  expect(ok.sent).toHaveLength(3);
  const bad = fake(500, 502, 500, 200);
  await expect(bad.sarvam.judge(input)).rejects.toMatchObject({ code: "failed" });
  expect(bad.sent).toHaveLength(3);
});

/** A clock that only moves when Yaani waits. It keeps each wait, in milliseconds. */
function clock(patienceMs?: number) {
  const waits: number[] = [];
  const now = () => waits.reduce((sum, ms) => sum + ms, 0);
  return { waits, options: { key: "k", now, wait: async (ms: number) => { waits.push(ms); }, ...(patienceMs === undefined ? {} : { patienceMs }) } };
}

test("a busy Sarvam gets a longer wait each time, and then the answer comes", async () => {
  const { sent, send } = fake(429, 503, 429, 429, 429);
  const { waits, options } = clock();
  expect(await createSarvam({ ...options, fetch: send }).judge(input)).toEqual({ yes: 0.5, no: 0.5, reason_match: 0.5 });
  expect(sent).toHaveLength(6);
  expect(waits).toEqual([1_000, 2_000, 4_000, 4_000, 4_000]);
});

test("one visit waits about 15 seconds for a busy Sarvam, and then says so", async () => {
  const { sent, send } = fake(...Array<number>(20).fill(429));
  const { waits, options } = clock();
  const sarvam = createSarvam({ ...options, fetch: send });
  await expect(sarvam.judge(input)).rejects.toMatchObject({ code: "busy" });
  expect(waits).toEqual([1_000, 2_000, 4_000, 4_000, 4_000]);
  // The visit's time is used up, so its next request is only tried again quickly.
  await expect(sarvam.judge(input)).rejects.toMatchObject({ code: "busy" });
  expect(waits.slice(5)).toEqual([300, 600]);
  expect(sent).toHaveLength(9);
});

test("somebody who can carry on without Sarvam waits less", async () => {
  const { send } = fake(...Array<number>(20).fill(429));
  const { waits, options } = clock(3_000);
  await expect(createSarvam({ ...options, fetch: send }).judge(input)).rejects.toMatchObject({ code: "busy" });
  expect(waits).toEqual([1_000, 2_000]);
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

/** What Sarvam 105B sent on 29 December for the made-up example on the Compare page, shortened. The list closes before "question". */
const ONE_BRACKET_TOO_MANY = '{"questions":[{"said":"How much will I pay in all?"],"question":"How much will I pay in all?"}]}';

test("Sarvam is told to send JSON, by either model, so that no bracket is out of place", async () => {
  const says = (content: string): [number, string] => [200, JSON.stringify({ choices: [{ message: { content } }] })];
  const { sent, sarvam } = fake(says("{}"), says("{}"));
  await sarvam.chat("s", "u");
  await sarvam.chat("s", "u", "gemma4");
  expect(sent.map(({ body }) => JSON.parse(String(body)).response_format)).toEqual([{ type: "json_object" }, { type: "json_object" }]);
  // We don't guess what a broken reply meant. It is asked for again.
  const broken = fake(says(ONE_BRACKET_TOO_MANY), says('{"questions":[]}'));
  expect(await broken.sarvam.chat("s", "u")).toEqual({ questions: [] });
  expect(broken.sent).toHaveLength(2);
});

test("a reply that is only the text of its one field is used, and never for a reply with more fields", async () => {
  const says = (content: string): [number, string] => [200, JSON.stringify({ choices: [{ message: { content } }] })];
  const text = '"3,600 rupees will be cut as the fee."';
  expect(await fake(says(text)).sarvam.chat("s", "u", undefined, "english")).toEqual({ english: "3,600 rupees will be cut as the fee." });
  expect(await fake(says("76,400 rupees will come, because 3,600 is cut. ")).sarvam.chat("s", "u", undefined, "english")).toEqual({ english: "76,400 rupees will come, because 3,600 is cut." });
  expect(await fake(says('{"english":"Yes."}')).sarvam.chat("s", "u", undefined, "english")).toEqual({ english: "Yes." });
  await expect(fake(says(text), says(text)).sarvam.chat("s", "u")).rejects.toMatchObject({ code: "failed" });
  await expect(fake(says('"cut short'), says('"one" "two"')).sarvam.chat("s", "u", undefined, "english")).rejects.toMatchObject({ code: "failed" });
  await expect(fake(says('{"english": "cut sh'), says("Here it is:\nYes.")).sarvam.chat("s", "u", undefined, "english")).rejects.toMatchObject({ code: "failed" });
  await expect(fake(says(" "), says("")).sarvam.chat("s", "u", undefined, "english")).rejects.toMatchObject({ code: "failed" });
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

test("Prism's choice gives the odds of each option, and nothing that was not asked for", async () => {
  const { sent, sarvam } = fake([200, JSON.stringify({ answers: { which: { choice: "a", probabilities: { a: 0.7, b: "0.3", c: 0.1 } } } })], [200, "{}"]);
  expect(await sarvam.pick({ question: "Q" }, "Which?", { a: "First", b: "Second" })).toEqual({ a: 0.7 });
  expect(JSON.parse(String(sent[0]!.body))).toMatchObject({ model: "sarvam-prism", state: { question: "Q" }, questions: { which: { type: "choice", instructions: "Which?", criteria: { a: "First", b: "Second" } } } });
  expect(await sarvam.pick({ question: "Q" }, "Which?", { a: "First" })).toEqual({});
});

test("one request asks Prism to choose, and to score some yes-or-no questions about the same text", async () => {
  const { sent, sarvam } = fake([200, JSON.stringify({ answers: { which: { probabilities: { a: 0.7, c: 0.1 } }, fee: { noul: 0.9 }, total: { noul: "low" }, invented: { noul: 1 } } })], [200, "{}"]);
  const ask = () => sarvam.weigh({ line: "L" }, { instructions: "Which?", options: { a: "First", b: "Second" } }, { fee: "Is it the fee?", total: "Is it the total?" });
  // An odds that didn't come, or came as a word, is left out.
  expect(await ask()).toEqual({ options: { a: 0.7 }, doubts: { fee: 0.9 } });
  expect(JSON.parse(String(sent[0]!.body))).toEqual({
    model: "sarvam-prism",
    state: { line: "L" },
    questions: {
      which: { type: "choice", instructions: "Which?", criteria: { a: "First", b: "Second" } },
      fee: { type: "noul", instructions: "Is it the fee?" },
      total: { type: "noul", instructions: "Is it the total?" },
    },
  });
  expect(await ask()).toEqual({ options: {}, doubts: {} });
});

test("one request asks Prism what each amount is and whether anything is in doubt", async () => {
  const asked = {
    question: "Q", answer: "A (₹3,600) kam padega", amounts: [{ name: "A", value: 3_600, asked: "What is A?" }],
    roles: { short: "The gap", other: "None of these" }, doubts: { asking: "Is it a question?", unsure: "Is it a guess?" },
  };
  const reply = { A: { probabilities: { short: 0.9, other: 0.1, invented: 1 } }, asking: { noul: 0.02 }, unsure: { noul: "low" } };
  const { sent, sarvam } = fake([200, JSON.stringify({ answers: reply })]);
  // A score that didn't come is left out, and code treats it as a doubt.
  expect(await sarvam.meanings(asked)).toEqual({ roles: { A: { short: 0.9, other: 0.1 } }, doubts: { asking: 0.02 } });
  expect(sent).toHaveLength(1);
  expect(JSON.parse(sent[0]!.body as string)).toEqual({
    model: "sarvam-prism",
    state: { question: "Q", answer: "A (₹3,600) kam padega" },
    questions: {
      A: { type: "choice", instructions: "What is A?", criteria: asked.roles },
      asking: { type: "noul", instructions: "Is it a question?" },
      unsure: { type: "noul", instructions: "Is it a guess?" },
    },
  });
  await expect(fake([200, "{}"]).sarvam.meanings(asked)).rejects.toMatchObject({ code: "failed" });
});

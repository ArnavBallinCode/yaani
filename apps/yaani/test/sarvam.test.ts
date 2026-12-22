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

test("no key fails without a call", async () => {
  await expect(createSarvam({}).judge(input)).rejects.toMatchObject({ code: "no_key" });
});

test("audio is heard twice: as spoken and in English", async () => {
  const { sarvam, sent } = fake();
  expect(await sarvam.transcribe(new Blob(["a"], { type: "audio/mp4" }), "hi")).toEqual({ original: "hello", english: "hello" });
  expect(sent.map(({ body }) => (body as FormData).get("mode")).sort()).toEqual(["transcribe", "translate"]);
});

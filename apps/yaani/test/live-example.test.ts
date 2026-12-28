import { readFileSync } from "node:fs";
import { expect, test, vi } from "vitest";
import { loanFixture } from "@yaani/core/server";
import { createSarvam } from "@/lib/sarvam";
import { agree, answer, start, type Deps, type Input } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { SUMMARY_LANGS, type SummaryLang } from "@/lib/summary-view";
import { replayFee } from "../app/sarvam/replay";
import replies from "../app/sarvam/replies.json";

const origin = "https://udaan-sample-finance.netlify.app";
const loan = loanFixture.facts.amount.value;
const clip = replies.en[0]!;

// Route the outgoing requests to the real loan service in memory. Stub speech
// with the authored example. This tests the UI protocol, not recognition.
function setup(lang: SummaryLang, index: number, mode: "normal" | "unmarked" | "down" | "changed" = "normal") {
  const { id, text } = replies[lang][index]!;
  const wav = readFileSync(new URL("../public/replies/" + id + ".wav", import.meta.url));
  const deps: Deps = {
    db: memoryStore(), now: Date.now,
    sarvam: {
      ...createSarvam({ fetch: async () => { throw new Error("Offline"); } }),
      judge: async () => ({}),
      meanings: async () => ({ roles: {}, doubts: {} }),
      transcribe: async (audio, language) => {
        expect(language).toBe(lang);
        expect(wav.equals(Buffer.from(await audio.arrayBuffer()))).toBe(true);
        const original = mode === "changed" ? "Yes" : text;
        // No English translation or Prism output in the test double.
        return { original, english: "" };
      },
    },
  };
  let session = "";
  let advanced = false;
  const requests: string[] = [];
  const send = async (path: string, init: RequestInit) => {
    expect(init.redirect).toBe("error");
    if (path === "/replies/" + id + ".wav") return new Response(wav, { headers: { "Content-Type": "audio/wav" } });
    if (path === "/api/v1/sessions") {
      const payload = JSON.parse(String(init.body));
      expect(payload).toMatchObject({ sampleTest: true, sitekey: "demo_loan", lang });
      const v = await start(deps, payload);
      session = v.id;
      return Response.json(mode === "unmarked" ? { ...v, sampleTest: undefined } : v);
    }
    expect(path).toBe("/api/v1/sessions/" + session + "/answers");
    const audio = init.body instanceof FormData;
    requests.push(audio ? "recording" : "setup");
    if (audio && mode === "down") return Response.json({ error: "voice_unavailable" }, { status: 503 });
    const input: Input = init.body instanceof FormData
      ? { turn: Number(init.body.get("turn")), audio: init.body.get("audio") as Blob }
      : JSON.parse(String(init.body));
    const view = await answer(deps, session, input);
    if (audio) advanced = view.step.id === "check2";
    return Response.json(view);
  };
  const checking = vi.fn();
  const run = () => replayFee(lang, id, loan, origin, new AbortController().signal, checking, send as typeof fetch);
  return { run, requests, checking, advanced: () => advanced, agreeNow: () => agree(deps, session) };
}

for (const lang of SUMMARY_LANGS) {
  test.each([0, 1])("rechecks the public " + lang + " sample %i and leaves agreement locked", async index => {
    const { run, checking, requests, advanced, agreeNow } = setup(lang, index);
    const outcome = await run();
    expect(outcome.heard === replies[lang][index]!.text).toBe(true);
    expect(outcome.decision === "passed").toBe(advanced());
    if (!index) expect(advanced()).toBe(false);
    if (lang === "en" && index === 1) expect(advanced()).toBe(true);
    expect(requests).toEqual([...Array(5).fill("setup"), "recording"]);
    expect(checking).toHaveBeenCalledTimes(1);
    await expect(agreeNow()).rejects.toMatchObject({ code: "not_passed" });
  });
}

test("never uses the saved pass as a live outcome", async () => {
  const { run } = setup("en", 1, "changed");
  expect((await run()).decision).toBe("held");
});

test.each(["unmarked", "down"] as const)("no result when the service is %s", async mode => {
  const { run, requests } = setup("en", 0, mode);
  await expect(run()).rejects.toThrow();
  if (mode === "unmarked") expect(requests).toEqual([]);
});

test("a different language's example is refused before any request", async () => {
  const send = vi.fn();
  await expect(replayFee("mr", clip.id, loan, origin, new AbortController().signal, vi.fn(), send)).rejects.toThrow();
  expect(send).not.toHaveBeenCalled();
});

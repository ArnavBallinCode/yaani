import type { Lang } from "@yaani/core";
import { PRISM_LABELS, type PrismLabel, type PrismResult } from "@yaani/core/server";

const BASE = "https://api.sarvam.ai";
const RETRY = new Set([429, 500, 502, 503]);

/** `code` is for our own logs. It never holds what a person said. */
export class SarvamError extends Error {
  constructor(readonly code: "no_key" | "wrong_key" | "no_credits" | "busy" | "timeout" | "failed", readonly status = 0) {
    super(`Sarvam: ${code}${status ? ` (${status})` : ""}`);
  }
}

export interface Transcripts {
  readonly original: string;
  readonly english: string;
}

export interface Sarvam {
  transcribe(audio: Blob, lang: Lang): Promise<Transcripts>;
  judge(input: { question: string; answer: string; rubric: string | null }): Promise<PrismResult>;
}

interface Options {
  readonly key?: string | undefined;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  readonly wait?: (ms: number) => Promise<unknown>;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
export const languageCode = (lang: Lang) => `${lang}-IN`;

export function createSarvam({ key, fetch: send = fetch, timeoutMs = 9_000, wait = sleep }: Options): Sarvam {
  async function call(path: string, body: () => FormData | string): Promise<Record<string, unknown>> {
    if (!key) throw new SarvamError("no_key");
    for (let attempt = 0; ; attempt++) {
      const data = body();
      let response: Response;
      try {
        response = await send(BASE + path, {
          method: "POST",
          headers: { "api-subscription-key": key, ...(typeof data === "string" ? { "content-type": "application/json" } : {}) },
          body: data,
          signal: AbortSignal.timeout(timeoutMs),
        });
      } catch (error) {
        // A slow call is not repeated: the person is waiting.
        throw new SarvamError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "failed");
      }
      if (response.ok) return (await response.json()) as Record<string, unknown>;
      const { status } = response;
      if (status === 401 || status === 403) throw new SarvamError("wrong_key", status);
      if (status === 402) throw new SarvamError("no_credits", status);
      const outOfSeats = status === 429 && (await response.text()).includes("seat_budget_exhausted_error");
      if (!RETRY.has(status) || outOfSeats || attempt >= 2) throw new SarvamError(status === 429 ? "busy" : "failed", status);
      await wait(300 * 2 ** attempt);
    }
  }

  const listen = async (audio: Blob, lang: Lang, mode: "transcribe" | "translate"): Promise<string> => {
    const result = await call("/speech-to-text", () => {
      const form = new FormData();
      form.append("file", audio, `answer.${audio.type.includes("mp4") ? "mp4" : audio.type.includes("wav") ? "wav" : "webm"}`);
      form.append("model", "saaras:v4");
      form.append("mode", mode);
      form.append("language_code", languageCode(lang));
      return form;
    });
    if (typeof result.transcript !== "string") throw new SarvamError("failed");
    return result.transcript.trim();
  };

  return {
    async transcribe(audio, lang) {
      const [original, english] = await Promise.all([listen(audio, lang, "transcribe"), listen(audio, lang, "translate")]);
      return { original, english };
    },
    async judge({ question, answer, rubric }) {
      const ask = (instructions: string) => ({ type: "noul", instructions });
      const questions: Partial<Record<PrismLabel, unknown>> = {
        yes: ask("Does the answer clearly say yes to the question?"),
        no: ask("Does the answer clearly say no to the question?"),
        ack_only: ask("Is the answer only an acknowledgement such as 'ok' or 'I understood', without answering the question?"),
        dont_know: ask("Does the person say that they do not know the answer?"),
        question: ask("Is the person asking a question of their own instead of answering?"),
        off_topic: ask("Is the answer about something unrelated to the question?"),
        ...(rubric ? { reason_match: ask(`Does the answer meet this description? ${rubric}`) } : {}),
      };
      const result = await call("/v2/systemone", () =>
        JSON.stringify({ model: "sarvam-prism", state: { question, answer }, questions }));
      const answers = result.answers as Record<string, { noul?: unknown }> | undefined;
      const labels = PRISM_LABELS.flatMap((label) => {
        const value = answers?.[label]?.noul;
        return typeof value === "number" ? [[label, value] as const] : [];
      });
      if (labels.length === 0) throw new SarvamError("failed");
      return Object.fromEntries(labels);
    },
  };
}

import type { CheckLang, Lang } from "@yaani/core";
import type { MoreLang, SpokenLang } from "./summary-view";
import { PRISM_LABELS, type Meant, type MeaningAsked, type PrismLabel, type PrismResult } from "@yaani/core/server";
import { hash } from "./tokens";

const BASE = "https://api.sarvam.ai";
const RETRY = new Set([429, 500, 502, 503]);
/** Too many requests, or Sarvam's own servers are full. Its guide says to treat both the same way. */
const BUSY = new Set([429, 503]);
/** How long to wait before each new try, in ms. Sarvam lets requests through again bit by bit, about one a second, so a longer wait helps. */
const BUSY_WAITS = [1_000, 2_000, 4_000, 4_000, 4_000];
const SHORT_WAITS = [300, 600];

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

/** `heard` is every word that was recognised. `clean` leaves out the "um"s, the repeats and the false starts. */
export interface Dictation {
  readonly heard: string;
  readonly clean: string;
}

/** An open model on Token Factory. It was trained apart from Sarvam 105B, so it tends to miss different things. */
export const SECOND_READER = "gemma4";
type Reader = "sarvam-105b-conversations" | typeof SECOND_READER;

/** One question for Prism, with a description of each answer. */
export interface PrismChoice<K extends string> { readonly instructions: string; readonly options: Readonly<Record<K, string>> }

export interface Sarvam {
  transcribe(audio: Blob, lang: CheckLang): Promise<Transcripts>;
  /** Words in any Indian language, and Sarvam's code for the language, such as "ta-IN". The code is null if Sarvam isn't sure. */
  hear(audio: Blob): Promise<{ text: string; code: string | null }>;
  /** For a longer account in the person's own words, up to 30 seconds. Never used to grade an answer. */
  dictate(audio: Blob, lang: Lang): Promise<Dictation>;
  judge(input: { question: string; answer: string; rubric: string | null }): Promise<PrismResult>;
  /** What Prism says that each amount in an answer is, and how likely each doubt is, in one request. */
  meanings(asked: MeaningAsked): Promise<Meant>;
  /** One quick reply as JSON. If it cannot be read twice in a row, that is a failure. */
  chat(system: string, user: string, model?: Reader, field?: string): Promise<Record<string, unknown>>;
  /** Prism's score from 0 to 1 for each question about the given text. */
  score<K extends string>(state: Record<string, string>, questions: Record<K, string>): Promise<Partial<Record<K, number>>>;
  /** Which of the options fits, as odds from 0 to 1 that add up to 1. Empty if Prism gives none. */
  pick<K extends string>(state: Record<string, string>, instructions: string, options: Readonly<Record<K, string>>): Promise<Partial<Record<K, number>>>;
  /** The same as `pick`, with a score from 0 to 1 for some yes-or-no questions about the same text, all in one request. */
  weigh<O extends string, D extends string>(state: Record<string, string>, choice: PrismChoice<O>, doubts: Readonly<Record<D, string>>): Promise<{ options: Partial<Record<O, number>>; doubts: Partial<Record<D, number>> }>;
  /** An English line in another language. Numbers stay in 0 to 9. */
  translate(text: string, lang: TranslationLang, model?: Translator): Promise<string>;
  /** A server-only fingerprint of the credential that passed the text check. */
  checkReminderAccount?(): Promise<string>;
  reminder?(audio: Blob, text: string, lang: Lang, selection: string): Promise<{ speech: Blob; transcript: string }>;
  /** An MP3 of the text. */
  speak(text: string, lang: SpokenLang): Promise<Uint8Array<ArrayBuffer>>;
  /** The words on a photo or a scan, one block to a line. Empty if there are none. */
  read(file: Blob, name: string): Promise<string>;
}

interface Options {
  readonly key?: string | undefined;
  readonly secondaryKey?: string | undefined;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  /** How long one visit may spend waiting for a busy Sarvam. After that, each request is only tried again quickly. */
  readonly patienceMs?: number | undefined;
  readonly wait?: (ms: number) => Promise<unknown>;
  readonly now?: () => number;
}

/** A page takes one or two seconds. The person is waiting, so it gives up well before the server does. */
const READ_EVERY = 700;
const READ_TRIES = 50;
/** Parts of a page that hold no terms. */
const NOT_TEXT = /image|figure|header|footer|page-number|logo|signature/i;

/** Mayura can write everyday language. Sarvam Translate knows more languages, but only its formal style. */
export type Translator = "mayura:v1" | "sarvam-translate:v1";
type TranslationLang = MoreLang | "hi" | "mr";
/** Keep a title and its sentence on the same model. In the reader scan, the
 * formal rendering recovered the numeric lines that failed validation. */
export function translatorsFor(lang: TranslationLang, text: string): { first: Translator; second?: Translator } {
  if (lang === "as" || lang === "mai" || lang === "ur" || lang === "hi" || lang === "mr") return { first: "sarvam-translate:v1" };
  return /\p{Nd}/u.test(text)
    ? { first: "sarvam-translate:v1", second: "mayura:v1" }
    : { first: "mayura:v1", second: "sarvam-translate:v1" };
}
export const VOICES: Record<SpokenLang, string> = {
  en: "simran_en_customer", hi: "ritu_hi_customer_warm", mr: "ritu_mr_insurance",
  bn: "roopa_bn_conversational", gu: "pooja_gu_customer", kn: "spoorthi_kn_customer", ml: "sreejith_ml_customer",
  od: "ipsita_or_customer", pa: "anand_pa_customer", ta: "nila_ta_customer", te: "bindu_te_customer",
};
/** Below this, the language that Sarvam names is only a guess. */
const SURE_OF_LANGUAGE = 0.5;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const listed = <T>(value: unknown): T[] => (Array.isArray(value) ? value : []);
export const languageCode = (lang: CheckLang) => `${lang}-IN`;

/** Tells Dictate what it is listening to. */
const TOLD = "A person in India repeats what a seller promised them about a loan, a policy or a plan. Every amount, rate, period and condition matters.";

/** The numbers that came back under these names. Anything else is left out, so it is never taken for a zero. */
const numbersIn = (names: readonly string[], find: (name: string) => unknown): Record<string, number> =>
  Object.fromEntries(names.flatMap((name) => {
    const value = find(name);
    return typeof value === "number" ? [[name, value]] : [];
  }));

/** The JSON object in a reply, which may have words around it. Null if there is none. Asked for one `field`, Sarvam 105B sometimes sends only its text, with or without quotes. */
function objectIn(content: string, field?: string): Record<string, unknown> | null {
  const text = content.trim();
  if (field !== undefined && /^[^{}"\n]+$/.test(text)) return { [field]: text };
  try {
    const isOnlyText = field !== undefined && text.startsWith('"');
    const reply: unknown = JSON.parse(isOnlyText ? text : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    if (isOnlyText && typeof reply === "string") return { [field]: reply };
    return typeof reply === "object" && reply !== null ? (reply as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function createSarvam({ key, secondaryKey, fetch: send = fetch, timeoutMs = 9_000, patienceMs = 15_000, wait = sleep, now = Date.now }: Options): Sarvam {
  // Each HTTP request gets a fresh client, so a top-up takes effect on the next request.
  let preferredKey = key?.trim();
  const backup = secondaryKey?.trim();
  const patientUntil = now() + patienceMs;

  type Account = { key: string | undefined; once?: boolean };
  async function call(path: string, body: (() => FormData | string) | null, account: Account = { key: preferredKey }, timeout = timeoutMs): Promise<Record<string, unknown>> {
    if (!account.key) throw new SarvamError("no_key");
    let retries = 0;
    for (;;) {
      const data = body?.();
      let response: Response;
      try {
        response = await send(BASE + path, {
          method: data === undefined ? "GET" : "POST",
          headers: { "api-subscription-key": account.key, ...(typeof data === "string" ? { "content-type": "application/json" } : {}) },
          ...(data === undefined ? {} : { body: data }),
          ...(account.once ? { redirect: "error" } : {}),
          signal: AbortSignal.timeout(timeout),
        });
      } catch (error) {
        // A slow call is not repeated: the person is waiting.
        throw new SarvamError(error instanceof Error && error.name === "TimeoutError" ? "timeout" : "failed");
      }
      if (response.ok) return (await response.json()) as Record<string, unknown>;
      const { status } = response;
      if (account.once) throw new SarvamError("failed", status);
      if (status === 401 || status === 403) throw new SarvamError("wrong_key", status);
      if (status === 402) {
        // A job ID belongs to the account that accepted the upload. Never move a poll or result lookup.
        if (!body || !backup || account.key === backup) throw new SarvamError("no_credits", status);
        preferredKey = backup;
        account.key = backup;
        continue;
      }
      const outOfSeats = status === 429 && (await response.text()).includes("seat_budget_exhausted_error");
      const pause = (BUSY.has(status) && now() < patientUntil ? BUSY_WAITS : SHORT_WAITS)[retries];
      if (!RETRY.has(status) || outOfSeats || pause === undefined) throw new SarvamError(status === 429 ? "busy" : "failed", status);
      await wait(pause);
      retries++;
    }
  }

  const named = (audio: Blob) => `answer.${audio.type.includes("mp4") ? "mp4" : audio.type.includes("wav") ? "wav" : "webm"}`;
  const listenFor = async (audio: Blob, language: string, mode: "transcribe" | "translate", account?: Account) => {
    const result = await call("/speech-to-text", () => {
      const form = new FormData();
      form.append("file", audio, named(audio));
      form.append("model", "saaras:v4");
      form.append("mode", mode);
      form.append("language_code", language);
      return form;
    }, account);
    if (typeof result.transcript !== "string") throw new SarvamError("failed");
    return { text: result.transcript.trim(), code: result.language_code, sure: result.language_probability };
  };
  const listen = async (audio: Blob, lang: CheckLang, mode: "transcribe" | "translate") => (await listenFor(audio, languageCode(lang), mode)).text;

  return {
    async chat(system, user, model = "sarvam-105b-conversations", field) {
      // An unreadable reply is not an empty one. "I found nothing" must never be said because of it.
      for (let attempt = 0; attempt < 2; attempt++) {
        // The full Sarvam 105B thinks before it answers, which takes too long here. This variant never does, and nor does Gemma.
        const result = await call("/v2/chat/completions", () => JSON.stringify({
          model, temperature: 0.1, max_tokens: 2_000,
          // Without this, Sarvam 105B sometimes closes a list too early, as in {"questions":[{"said":"..."],"question":"..."}]}, and the reply can't be read.
          response_format: { type: "json_object" },
          messages: [{ role: "system", content: system }, { role: "user", content: user }],
        }));
        const content = (result.choices as { message?: { content?: unknown } }[] | undefined)?.[0]?.message?.content;
        const reply = typeof content === "string" ? objectIn(content, field) : null;
        if (reply) return reply;
      }
      throw new SarvamError("failed");
    },
    async score(state, questions) {
      const names = Object.keys(questions) as (keyof typeof questions)[];
      const result = await call("/v2/systemone", () => JSON.stringify({
        model: "sarvam-prism", state, questions: Object.fromEntries(names.map((name) => [name, { type: "noul", instructions: questions[name] }])),
      }));
      const answers = result.answers as Record<string, { noul?: unknown }> | undefined;
      const scores: Partial<Record<(typeof names)[number], number>> = {};
      for (const name of names) {
        const value = answers?.[name]?.noul;
        if (typeof value === "number") scores[name] = value;
      }
      return scores;
    },
    async pick(state, instructions, options) {
      return (await this.weigh(state, { instructions, options }, {})).options;
    },
    async weigh<O extends string, D extends string>(state: Record<string, string>, { instructions, options }: PrismChoice<O>, doubts: Readonly<Record<D, string>>) {
      const { answers } = await call("/v2/systemone", () => JSON.stringify({
        model: "sarvam-prism", state,
        questions: {
          which: { type: "choice", instructions, criteria: options },
          ...Object.fromEntries(Object.entries(doubts).map(([name, asked]) => [name, { type: "noul", instructions: asked }])),
        },
      }));
      const replies = answers as Record<string, { noul?: unknown; probabilities?: Record<string, unknown> } | undefined> | undefined;
      return {
        options: numbersIn(Object.keys(options), (name) => replies?.which?.probabilities?.[name]) as Partial<Record<O, number>>,
        doubts: numbersIn(Object.keys(doubts), (name) => replies?.[name]?.noul) as Partial<Record<D, number>>,
      };
    },
    async translate(text, lang, model = translatorsFor(lang, text).first) {
      const { translated_text: said } = await call("/translate", () => JSON.stringify({
        input: text, source_language_code: "en-IN", target_language_code: `${lang}-IN`,
        model, mode: model === "mayura:v1" ? "modern-colloquial" : "formal", numerals_format: "international",
      }));
      if (typeof said !== "string" || !said.trim()) throw new SarvamError("failed");
      return said.trim();
    },
    async checkReminderAccount() {
      // This fixed text is the only request allowed to switch accounts. It contains no user input.
      const probe = async (credential: string | undefined) => {
        if (!credential) throw new SarvamError("no_key");
        const result = await call("/text-lid", () => JSON.stringify({ input: "Hello, how are you?" }),
          { key: credential, once: true }, 4_000);
        if (result?.language_code !== "en-IN") throw new SarvamError("failed");
        return hash(credential);
      };
      const primary = key?.trim();
      try {
        return await probe(primary);
      } catch (error) {
        if (!(error instanceof SarvamError) || error.status !== 402 || !backup || primary === backup) throw error;
        return probe(backup);
      }
    },
    async reminder(audio, text, lang, selection) {
      // A key rotation between requests must never silently move a voice to another account.
      const selected = [key?.trim(), backup].find(k => k && hash(k) === selection);
      if (!selected) throw new SarvamError("no_key");
      const account = { key: selected, once: true };
      const body = new FormData();
      body.set("ref_audio", audio, "sample.wav");
      body.set("text", text);
      body.set("language_code", languageCode(lang));
      body.set("output_audio_codec", "wav");
      body.set("enable_qc", "true");
      body.set("enable_cached_responses", "false");
      const result = await call("/voices/clone", () => body, account, 30_000);
      if (typeof result.audio_b64 !== "string" || result.audio_b64.length > 2_000_000) throw new SarvamError("failed");
      const bytes = Buffer.from(result.audio_b64, "base64");
      if (bytes.length < 1000 || bytes.toString("ascii", 0, 4) !== "RIFF" ||
        bytes.toString("ascii", 8, 12) !== "WAVE") throw new SarvamError("failed");
      const speech = new Blob([new Uint8Array(bytes)], { type: "audio/wav" });
      const { text: transcript } = await listenFor(speech, languageCode(lang), "transcribe", account);
      return { speech, transcript };
    },
    async speak(text, lang) {
      const { audios } = await call("/text-to-speech", () => JSON.stringify({
        text, target_language_code: `${lang}-IN`, model: "bulbul:v4-flash", speaker: VOICES[lang], output_audio_codec: "mp3", speech_sample_rate: 24000,
      }));
      const audio = (audios as unknown[] | undefined)?.[0];
      if (typeof audio !== "string") throw new SarvamError("failed");
      return new Uint8Array(Buffer.from(audio, "base64"));
    },
    async read(file, name) {
      // Capture the key used for this job even if another operation switches accounts while we wait.
      const account = { key: preferredKey };
      const { job_id: id } = await call("/doc-ai/v1/job/parse", () => {
        const form = new FormData();
        form.append("file", file, name);
        form.append("output_format", "md");
        return form;
      }, account);
      if (typeof id !== "string" || !/^[\w-]+$/.test(id)) throw new SarvamError("failed");
      for (let tries = 0; tries < READ_TRIES; tries++) {
        await wait(READ_EVERY);
        const { status } = await call(`/doc-ai/v1/job/${id}/status`, null, account);
        if (status === "failed" || status === "rejected") throw new SarvamError("failed");
        if (status !== "completed" && status !== "partially_completed") continue;
        const { documents } = await call(`/doc-ai/v1/job/${id}/results`, null, account);
        return listed<{ pages?: unknown }>(documents).flatMap(({ pages }) => listed<{ page_num?: number; blocks?: unknown }>(pages))
          .toSorted((a, b) => (a.page_num ?? 0) - (b.page_num ?? 0))
          .flatMap(({ blocks }) => listed<{ text?: unknown; layout_tag?: unknown; reading_order?: number }>(blocks).toSorted((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)))
          .flatMap(({ text, layout_tag: tag }) => (typeof text === "string" && !NOT_TEXT.test(String(tag)) ? [text.replace(/<br\s*\/?>|<\/(?:tr|p|li)>/gi, "\n").replace(/<[^>]+>/g, " ").replace(/[^\S\n]+/g, " ").trim()] : []))
          .filter(Boolean).join("\n");
      }
      throw new SarvamError("timeout");
    },
    async transcribe(audio, lang) {
      const [original, english] = await Promise.all([listen(audio, lang, "transcribe"), listen(audio, lang, "translate")]);
      return { original, english };
    },
    async hear(audio) {
      const { text, code, sure } = await listenFor(audio, "unknown", "transcribe");
      return { text, code: typeof code === "string" && !(typeof sure === "number" && sure < SURE_OF_LANGUAGE) ? code : null };
    },
    async dictate(audio, lang) {
      const { transcript, text } = await call("/v2/dictate", () => {
        const form = new FormData();
        form.append("file", audio, named(audio));
        form.append("language_code", languageCode(lang));
        form.append("context", JSON.stringify({ text: TOLD }));
        return form;
      });
      if (typeof transcript !== "string" || typeof text !== "string") throw new SarvamError("failed");
      return { heard: transcript.trim(), clean: text.trim() };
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
    async meanings({ question, answer, amounts, roles, doubts }) {
      const { answers } = await call("/v2/systemone", () => JSON.stringify({
        model: "sarvam-prism", state: { question, answer },
        questions: {
          ...Object.fromEntries(amounts.map(({ name, asked }) => [name, { type: "choice", instructions: asked, criteria: roles }])),
          ...Object.fromEntries(Object.entries(doubts).map(([name, instructions]) => [name, { type: "noul", instructions }])),
        },
      }));
      if (typeof answers !== "object" || answers === null) throw new SarvamError("failed");
      const replies = answers as Record<string, { noul?: unknown; probabilities?: Record<string, unknown> } | undefined>;
      return {
        roles: Object.fromEntries(amounts.map(({ name }) => [name, numbersIn(Object.keys(roles), (role) => replies[name]?.probabilities?.[role])])),
        doubts: numbersIn(Object.keys(doubts), (name) => replies[name]?.noul),
      };
    },
  };
}

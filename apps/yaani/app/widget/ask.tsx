"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { askText, type AskWords } from "@/lib/ask-text";
import { MAX_EARLIER, type Asked, type Earlier, type SpokenLang, type SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import type { ErrorCode } from "@/lib/view";
import { usePlayer } from "./use-voice";

interface Source {
  lang: SpokenLang;
  /** What to say when a question can't be answered, in the same language. */
  errors: Readonly<Record<ErrorCode, string>>;
  /** Where the question goes, and what goes with it. */
  path: string;
  extra?: () => Record<string, unknown>;
  sound: boolean;
  /** The lines behind the answer, to mark on the page. */
  onAnswer: (asked: Asked) => void;
}

/** How a question ended: `false` if something else began first, `shown` if nothing was said aloud. */
export type AskEnd = "spoken" | "shown" | false;

/** Looks up a person's own question and says the answer. It remembers the last few, so "why?" makes sense. */
export function useAsk({ lang, errors, path, extra, sound, onAnswer }: Source) {
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<Asked | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { play, stop: hush, unlock, speaking } = usePlayer();
  /** Kept only here, in the tab. It goes with the next question and is gone when the check starts again. */
  const memory = useRef<readonly Earlier[]>([]);
  const forget = useCallback(() => { memory.current = []; }, []);
  const request = useRef<AbortController | null>(null);
  // Sound can be turned off while the answer is on its way.
  const isLoud = useRef(sound);
  useEffect(() => { isLoud.current = sound; }, [sound]);

  /** Stops the voice, and drops an answer that is still on its way. */
  const stop = useCallback(() => {
    request.current?.abort();
    hush();
    setBusy(false);
  }, [hush]);
  const clear = useCallback(() => {
    stop();
    setAsked(null);
    setNotice(null);
  }, [stop]);
  useEffect(() => () => { request.current?.abort(); }, []);

  const send = async (question: string | Blob): Promise<AskEnd> => {
    clear();
    request.current = new AbortController();
    const { signal } = request.current;
    setBusy(true);
    let init: RequestInit = { headers: { "content-type": "application/json" }, body: JSON.stringify({ ...extra?.(), question, lang, earlier: memory.current }) };
    if (question instanceof Blob) {
      const body = new FormData();
      body.append("audio", question);
      body.append("earlier", JSON.stringify(memory.current));
      init = { body };
    }
    const response = await fetch(path, { method: "POST", signal, ...init }).catch(() => null);
    const reply = (await response?.json().catch(() => null)) as (Asked & { error?: ErrorCode }) | null | undefined;
    if (signal.aborted) return false;
    setBusy(false);
    if (!response?.ok || !reply) {
      setNotice(errors[reply?.error ?? "server"]);
      return "shown";
    }
    setAsked(reply);
    memory.current = [...memory.current, { question: reply.question, quotes: reply.quotes }].slice(-MAX_EARLIER);
    onAnswer(reply);
    const said = reply.line ?? reply.say;
    if (!said || !isLoud.current) return "shown";
    const speech = await fetch("/api/v1/summary/speech", { method: "POST", signal, headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, ...said }) }).catch(() => null);
    const clip = speech?.ok ? await speech.blob().catch(() => null) : null;
    const url = clip && URL.createObjectURL(clip);
    // The answer is on screen either way.
    const isSaid = url !== null && !signal.aborted && isLoud.current && (await play([url]));
    if (url) URL.revokeObjectURL(url);
    if (signal.aborted) return false;
    // They were asked to read the line themselves, so nothing carries on by itself.
    return isSaid && reply.outcome !== "line_only" ? "spoken" : "shown";
  };
  return { busy, speaking, asked, notice, setNotice, send, stop, clear, forget, unlock };
}

export function AskChoices({ choices, busy, onChoose }: {
  choices: readonly string[]; busy: boolean; onChoose: (choice: string) => void;
}) {
  return <div className="clarify">
    {choices.map((choice) => (
      <button className="plain" type="button" key={choice} disabled={busy} onClick={() => onChoose(choice)}>{choice}</button>
    ))}
  </div>;
}

export function Answered({ t, busy, asked, notice, onChoose }: {
  t: AskWords; busy: boolean; asked: Asked | null; notice: string | null;
  onChoose?: (choice: string) => void;
}) {
  return (
    <div className="found" aria-live="polite">
      {asked && <p className="heard"><span>{t.asked}</span> {asked.question}</p>}
      {busy && <p className="body">{t.looking}…</p>}
      {notice && <p className="note">{notice}</p>}
      {asked && (
        <>
          {asked.line ? <>{!asked.choices && <h2>{asked.line.title}</h2>}<p className="body">{asked.line.text}</p></> : asked.outcome !== "answered" && asked.outcome !== "clarify" && <p className="body">{t[asked.outcome]}</p>}
          {asked.choices && onChoose && <AskChoices choices={asked.choices} busy={busy} onChoose={onChoose} />}
          {asked.quotes.length > 0 && (
            <figure className="quote">
              <figcaption>{t.from}</figcaption>
              {asked.quotes.map((quote) => <blockquote key={quote} lang="und"><mark>{quote}</mark></blockquote>)}
            </figure>
          )}
        </>
      )}
    </div>
  );
}

interface FormProps {
  t: AskWords;
  busy: boolean;
  onAsk: (question: string) => void;
  /** Whether something is typed and not sent yet. */
  onDraft?: (isDraft: boolean) => void;
  /** Absent in the panel, which sits in pages that have not given it the microphone. */
  mic?: { readonly on: boolean; readonly meter: RefObject<HTMLButtonElement | null>; readonly toggle: () => void };
}

export const Mic = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
);

/** Where a person types or speaks their own question. */
export function AskForm({ t, busy, onAsk, onDraft, mic }: FormProps) {
  const [draft, setDraft] = useState("");
  function change(value: string) {
    setDraft(value);
    onDraft?.(value.trim() !== "");
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    onAsk(draft.trim());
    change("");
  }
  // While it listens there is no text box, because a keyboard would cover half a phone.
  if (mic?.on) {
    return (
      <button className="mic" ref={mic.meter} data-live onClick={mic.toggle}>
        <span className="disc"><Mic /></span><span role="status">{t.listening}</span>
      </button>
    );
  }
  return (
    <>
      <form className="type" onSubmit={submit}>
        <label htmlFor="yaani-ask">{t.label}</label>
        <input id="yaani-ask" placeholder={t.placeholder} value={draft} onChange={(event) => change(event.target.value)} maxLength={300} autoComplete="off" autoFocus={mic !== undefined} enterKeyHint="send" />
        <button className="primary" disabled={busy || !draft.trim()}>{t.ask}</button>
      </form>
      {mic && !busy && <div className="links"><button onClick={mic.toggle}>{t.speak}</button></div>}
    </>
  );
}

/** A question about a page, in the summary panel. */
export function Ask({ lang, paused, ...source }: Omit<Source, "errors" | "lang"> & { lang: SummaryLang; paused: boolean }) {
  const t = askText[lang];
  const { busy, asked, notice, send, unlock, stop } = useAsk({ ...source, lang, errors: errorText[lang] });
  useEffect(() => { if (paused) stop(); }, [paused, stop]);
  const ask = (question: string) => { unlock(); void send(question); };
  return (
    <section style={paused ? { display: "none" } : undefined} className="asking" aria-label={t.label}>
      <AskForm t={t} busy={busy} onAsk={ask} />
      <Answered t={t} busy={busy} asked={asked} notice={notice} onChoose={ask} />
      <p className="fine">{t.limits}</p>
    </section>
  );
}

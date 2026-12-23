"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { askText } from "@/lib/ask-text";
import type { Asked, SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import type { ErrorCode } from "@/lib/view";
import { usePlayer, useRecorder } from "./use-voice";

interface Source {
  lang: SummaryLang;
  /** Where the question goes, and what goes with it. */
  path: string;
  extra?: () => Record<string, unknown>;
  sound: boolean;
  /** The lines behind the answer, to mark on the page. */
  onAnswer: (asked: Asked) => void;
}

/** Looks up a person's own question and says the answer. */
export function useAsk({ lang, path, extra, sound, onAnswer }: Source) {
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<Asked | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { play, stop: hush, unlock } = usePlayer();
  const run = useRef(0);
  // Sound can be turned off while the answer is on its way.
  const isLoud = useRef(sound);
  useEffect(() => { isLoud.current = sound; }, [sound]);

  /** Stops the voice, and drops an answer that is still on its way. */
  const stop = useCallback(() => {
    run.current++;
    hush();
    setBusy(false);
  }, [hush]);
  const clear = useCallback(() => {
    stop();
    setAsked(null);
    setNotice(null);
  }, [stop]);
  useEffect(() => () => { run.current++; }, []);

  /** True once the answer, or the reason there is none, has been shown and said. False if something else began first. */
  const send = async (question: string | Blob): Promise<boolean> => {
    clear();
    const mine = run.current;
    setBusy(true);
    let init: RequestInit = { headers: { "content-type": "application/json" }, body: JSON.stringify({ ...extra?.(), question, lang }) };
    if (question instanceof Blob) {
      const body = new FormData();
      body.append("audio", question);
      init = { body };
    }
    const response = await fetch(path, { method: "POST", ...init }).catch(() => null);
    const reply = (await response?.json().catch(() => null)) as (Asked & { error?: ErrorCode }) | null | undefined;
    if (run.current !== mine) return false;
    setBusy(false);
    if (!response?.ok || !reply) {
      setNotice(errorText[lang][reply?.error ?? "server"]);
      return true;
    }
    setAsked(reply);
    onAnswer(reply);
    if (!reply.line || !isLoud.current) return true;
    const speech = await fetch("/api/v1/summary/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, ...reply.line }) }).catch(() => null);
    const url = speech?.ok ? URL.createObjectURL(await speech.blob()) : null;
    // The answer is on screen either way.
    if (url && run.current === mine && isLoud.current) await play([url]);
    if (url) URL.revokeObjectURL(url);
    return run.current === mine;
  };
  return { busy, asked, notice, setNotice, send, stop, clear, unlock };
}

export function Answered({ lang, busy, asked, notice }: { lang: SummaryLang; busy: boolean; asked: Asked | null; notice: string | null }) {
  const t = askText[lang];
  return (
    <div className="found" aria-live="polite">
      {asked && <p className="heard"><span>{t.asked}</span> {asked.question}</p>}
      {busy && <p className="body">{t.looking}…</p>}
      {notice && <p className="note">{notice}</p>}
      {asked && (
        <>
          {asked.line ? <><h2>{asked.line.title}</h2><p className="body">{asked.line.text}</p></> : asked.outcome !== "answered" && <p className="body">{t[asked.outcome]}</p>}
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

/** A question of the person's own, on a step that asks nothing. It never counts towards the check. */
export function Ask({ canSpeak = false, ...source }: Source & {
  /** The panel sits in pages that have not given it the microphone. */
  canSpeak?: boolean;
}) {
  const { lang } = source;
  const t = askText[lang];
  const [draft, setDraft] = useState("");
  const { busy, asked, notice, setNotice, send, stop, unlock } = useAsk(source);

  const recorder = useRecorder((audio) => void send(audio), useCallback(() => setNotice(errorText[lang].no_mic), [lang, setNotice]));
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    recorder.stop(false);
    unlock();
    void send(draft.trim());
    setDraft("");
  }

  return (
    <section className="asking" aria-label={t.label}>
      <form className="type" onSubmit={submit}>
        <label htmlFor="yaani-ask">{t.label}</label>
        <input id="yaani-ask" placeholder={t.placeholder} value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={300} autoComplete="off" autoFocus={canSpeak} enterKeyHint="send" />
        <button className="primary" disabled={busy || !draft.trim()}>{t.ask}</button>
      </form>
      {canSpeak && !busy && (
        <div className="links">
          <button ref={recorder.meter} onClick={() => { unlock(); if (recorder.recording) recorder.stop(); else { stop(); void recorder.start(); } }}>{recorder.recording ? t.listening : t.speak}</button>
        </div>
      )}
      <Answered lang={lang} busy={busy} asked={asked} notice={notice} />
      <p className="fine">{t.limits}</p>
    </section>
  );
}

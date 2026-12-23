"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { askText } from "@/lib/ask-text";
import type { Asked, SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import type { ErrorCode } from "@/lib/view";
import { usePlayer, useRecorder } from "./use-voice";

interface Props {
  lang: SummaryLang;
  /** Where the question goes, and what goes with it. */
  path: string;
  extra?: () => Record<string, unknown>;
  /** The panel sits in pages that have not given it the microphone. */
  canSpeak?: boolean;
  sound: boolean;
  /** The lines behind the answer, to mark on the page. */
  onAnswer: (asked: Asked) => void;
}

/** A question of the person's own, answered from the terms. It never counts towards the check. */
export function Ask({ lang, path, extra, canSpeak = false, sound, onAnswer }: Props) {
  const t = askText[lang];
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [asked, setAsked] = useState<Asked | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { play, stop, unlock } = usePlayer();
  const isHere = useRef(true);
  useEffect(() => {
    isHere.current = true;
    return () => { isHere.current = false; };
  }, []);

  const send = async (question: string | Blob) => {
    if (busy) return;
    stop();
    setBusy(true);
    setNotice(null);
    setAsked(null);
    let init: RequestInit = { headers: { "content-type": "application/json" }, body: JSON.stringify({ ...extra?.(), question, lang }) };
    if (question instanceof Blob) {
      const body = new FormData();
      body.append("audio", question);
      init = { body };
    }
    const response = await fetch(path, { method: "POST", ...init }).catch(() => null);
    const reply = (await response?.json().catch(() => null)) as (Asked & { error?: ErrorCode }) | null | undefined;
    if (!isHere.current) return;
    setBusy(false);
    if (!response?.ok || !reply) return setNotice(errorText[lang][reply?.error ?? "server"]);
    setAsked(reply);
    setDraft("");
    onAnswer(reply);
    if (!reply.line || !sound) return;
    const speech = await fetch("/api/v1/summary/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, ...reply.line }) }).catch(() => null);
    const url = speech?.ok ? URL.createObjectURL(await speech.blob()) : null;
    // The answer is on screen either way.
    if (url && isHere.current) await play([url]);
    if (url) URL.revokeObjectURL(url);
  };

  const recorder = useRecorder((audio) => void send(audio), useCallback(() => setNotice(errorText[lang].no_mic), [lang]));
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    recorder.stop(false);
    unlock();
    void send(draft.trim());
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
      <div aria-live="polite">
        {busy && <p className="body">{t.looking}…</p>}
        {notice && <p className="note">{notice}</p>}
        {asked && (
          <div className="found">
            <p className="heard"><span>{t.asked}</span> {asked.question}</p>
            {asked.line ? <><h2>{asked.line.title}</h2><p className="body">{asked.line.text}</p></> : asked.outcome !== "answered" && <p className="body">{t[asked.outcome]}</p>}
            {asked.quotes.length > 0 && (
              <figure className="quote">
                <figcaption>{t.from}</figcaption>
                {asked.quotes.map((quote) => <blockquote key={quote} lang="und"><mark>{quote}</mark></blockquote>)}
              </figure>
            )}
          </div>
        )}
      </div>
      <p className="fine">{t.limits}</p>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { loanText } from "@/lib/loan-text";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import { ToolHeader } from "../../tool";
import { useRecorder } from "../../widget/use-voice";
import { reminderWords } from "./words";
import { sampleWav } from "./wav";

function Player({ clip, name, download, onError }: { clip: Blob; name: string; download?: string; onError: () => void }) {
  const [url, setUrl] = useState("");
  const player = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const audio = player.current;
    const src = URL.createObjectURL(clip);
    setUrl(src);
    return () => { audio?.pause(); URL.revokeObjectURL(src); };
  }, [clip]);
  return <>
    <strong>{name}</strong>
    <audio ref={player} src={url || undefined} controls aria-label={name} onError={onError} />
    {download && url && <a className="button" download="yaani-ai-reminder.wav" href={url}>{download} ↓</a>}
  </>;
}

function Record({ lang, clear }: { lang: SummaryLang; clear: () => void }) {
  const t = reminderWords(lang);
  const [consent, allow] = useState(false);
  const [sample, preview] = useState<Blob | null>(null);
  const [result, show] = useState<Blob | null>(null);
  const [pending, wait] = useState("");
  const [elapsed, tick] = useState(0);
  const [error, fail] = useState("");
  const request = useRef<AbortController | null>(null);
  const blocked = () => { wait(""); fail(t.blocked); };
  const tooShort = () => { wait(""); fail(t.short); preview(null); allow(false); };
  const mic = useRecorder(async recording => {
    wait(t.preparing);
    const wav = await sampleWav(recording).catch(() => null);
    if (!wav) return tooShort();
    wait("");
    preview(wav);
  }, blocked, 3000);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!mic.recording) return;
    wait("");
    tick(0);
    const timer = setInterval(() => tick(n => n + 1), 1000);
    const end = setTimeout(() => mic.stop(), 14_000);
    return () => { clearInterval(timer); clearTimeout(end); };
  }, [mic.recording, mic.stop]);

  async function create() {
    if (!sample || !consent || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    wait(t.checking);
    fail("");
    let uploading = false;
    const timeout = setTimeout(() => controller.abort(), 50_000);
    try {
      const check = await fetch("/api/v1/reminder/prepare", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang }), signal: controller.signal, redirect: "error",
      });
      const ticket: unknown = check.ok ? (await check.json())?.ticket : null;
      if (typeof ticket !== "string" || !/^[\w-]{32}$/.test(ticket)) {
        fail(check.status === 429 ? t.limited : t.unavailable);
        return;
      }
      controller.signal.throwIfAborted();
      const form = new FormData();
      form.set("ticket", ticket);
      form.set("audio", sample, "sample.wav");
      form.set("lang", lang);
      form.set("consent", "own-voice-once");
      uploading = true;
      wait(t.waiting);
      const response = await fetch("/api/v1/reminder", {
        method: "POST", body: form, signal: controller.signal, redirect: "error",
      });
      if (!response.ok || response.headers.get("content-type") !== "audio/wav") {
        fail(response.status === 429 ? t.limited : response.status === 400 ? t.short : t.failed);
        return;
      }
      show(await response.blob());
    } catch {
      fail(uploading ? t.failed : t.unavailable);
    } finally {
      clearTimeout(timeout);
      request.current = null;
      if (uploading) preview(null);
      allow(false);
      wait("");
    }
  }

  return <section className="tour-sheet voice-card" aria-label={t.title}>
    {result ? <Player clip={result} name={t.output} download={t.save} onError={() => fail(t.failed)} /> : sample ? <>
      {!pending && <Player clip={sample} name={t.preview} onError={tooShort} />}
      <p className="fine">{t.privacy}</p>
      <label><input type="checkbox" checked={consent} disabled={!!pending} onChange={e => allow(e.target.checked)} />{t.consent}</label>
      <button className="primary" disabled={!!pending || !consent} onClick={create}>{t.create}</button>
    </> : <>
      <strong className="voice-read">
        <svg aria-hidden="true" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M3 13v6m5-11v16m5-21v26m6-19v12m5-15v18m5-13v8" />
        </svg>
        {t.read}
      </strong>
      <blockquote>“{t.phrase}”</blockquote>
      <p className="fine">{t.privacy}</p>
      <button className="primary" ref={mic.meter} data-recording={mic.recording} disabled={!!pending && !mic.recording}
        onClick={() => {
          if (mic.recording) return mic.stop();
          fail(""); wait(t.allow);
          void mic.start(tooShort).catch(blocked);
        }}>{mic.recording ? t.stop : t.record}</button>
      {mic.recording && <span className="voice-time">{t.listening} · {elapsed}s</span>}
    </>}
    <div role="status">{pending}</div>
    {error && <p role="alert">{error}</p>}
    {(sample || result || pending || mic.recording) && <button className="link" onClick={clear}>{t.clear}</button>}
  </section>;
}

export function Reminder({ lines, quote }: { lines: Record<SummaryLang, string>; quote: string }) {
  const [lang, choose] = useState<SummaryLang>("en");
  const [take, reset] = useState(0);
  useEffect(() => choose(savedLang()), []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const t = reminderWords(lang);
  return <div className="tool journey reminder" lang={lang}>
    <ToolHeader lang={lang} label={loanText[lang].language} disabled={false} onChoose={l => { saveLang(l); choose(l); }} />
    <main className="site tour">
      <div className="tour-bar"><a href="/demo">← {t.back}</a><a href="/demo/loan">{t.type} →</a></div>
      <div className="tour-intro">
        <h1>{t.title}</h1>
        <p className="lead">{lines[lang].split(/(₹[\d,]+)/).map((s, i) => i % 2 ? <mark key={i}>{s}</mark> : s)}</p>
        <figure className="tour-source"><figcaption>Udaan Sample Finance · {t.source}</figcaption>
          <blockquote lang="en">{quote}</blockquote>
        </figure>
      </div>
      <Record key={lang + take} lang={lang} clear={() => reset(take + 1)} />
    </main>
  </div>;
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { summaryText, type SummaryText } from "@/lib/summary-text";
import { SUMMARY_LANGS, type Summary, type SummaryKind, type SummaryLang, type SummaryLine } from "@/lib/summary-view";
import { Ask } from "../widget/ask";
import { usePlayer } from "../widget/use-voice";

const NAMES: Record<SummaryLang, string> = { en: "English", hi: "हिन्दी", mr: "मराठी" };
const SAVED = "yaani-language";

interface Job {
  readonly kind: SummaryKind;
  readonly text: string;
}
type State =
  | { readonly is: "waiting" }
  | { readonly is: "reading"; readonly words: number }
  | { readonly is: "done"; readonly summary: Summary }
  | { readonly is: "failed"; readonly why: keyof SummaryText["errors"] };

/** Blocked storage must not stop the panel. */
function savedLang(): SummaryLang {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(SAVED);
  } catch { /* Private windows can refuse it. */ }
  const wanted = [saved, ...navigator.languages.map((tag) => tag.slice(0, 2))];
  return wanted.find((lang): lang is SummaryLang => SUMMARY_LANGS.includes(lang as SummaryLang)) ?? "en";
}

const linesIn = (summary: Summary, lang: SummaryLang) => summary.points.flatMap(({ quote, lines }) => (lines[lang] ? [{ quote, line: lines[lang] }] : []));

export function SummaryPanel({ parent }: { parent: string }) {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [state, setState] = useState<State>({ is: "waiting" });
  const [active, setActive] = useState<number | null>(null);
  const [voiceDown, setVoiceDown] = useState(false);
  const job = useRef<Job | null>(null);
  /** Goes up whenever something new should stop what is being read or spoken. */
  const turn = useRef(0);
  const langNow = useRef<SummaryLang>("en");
  const clips = useRef(new Map<string, Promise<string | null>>());
  const heading = useRef<HTMLHeadingElement>(null);
  const player = usePlayer();
  const { play, stop, unlock } = player;
  const t = summaryText[lang];

  const tell = useCallback((message: Record<string, unknown>) => {
    if (window.parent !== window) window.parent.postMessage({ source: "yaani-summary", ...message }, parent);
  }, [parent]);

  const clip = useCallback((line: SummaryLine, as: SummaryLang) => {
    const known = clips.current.get(line.signature);
    if (known) return known;
    const made = fetch("/api/v1/summary/speech", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang: as, ...line }) })
      .then(async (response) => (response.ok ? URL.createObjectURL(await response.blob()) : null), () => null);
    clips.current.set(line.signature, made);
    void made.then((url) => { if (!url) clips.current.delete(line.signature); });
    return made;
  }, []);

  const quiet = useCallback(() => {
    turn.current++;
    stop();
  }, [stop]);

  const speak = useCallback(async (summary: Summary, as: SummaryLang, from: number, to?: number) => {
    quiet();
    const mine = turn.current;
    setVoiceDown(false);
    const lines = linesIn(summary, as);
    for (let i = from; i < (to ?? lines.length); i++) {
      const { line, quote } = lines[i]!;
      setActive(i);
      tell({ type: "quote", quote, title: line.title, lang: as });
      const next = lines[i + 1];
      const url = await clip(line, as);
      if (turn.current !== mine) return;
      if (!url) return setVoiceDown(true);
      if (next && i + 1 < (to ?? lines.length)) void clip(next.line, as);
      // False when the browser wants a tap first. The Listen button is there for that.
      if (!(await play([url])) || turn.current !== mine) return;
    }
  }, [clip, play, quiet, tell]);

  const read = useCallback(async (next: Job) => {
    quiet();
    const mine = turn.current;
    job.current = next;
    setActive(null);
    setVoiceDown(false);
    tell({ type: "clear" });
    setState({ is: "reading", words: next.text.split(/\s+/).filter(Boolean).length });
    const response = await fetch("/api/v1/summary", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(next) }).catch(() => null);
    const body = (await response?.json().catch(() => null)) as (Summary & { error?: string }) | null | undefined;
    if (turn.current !== mine) return;
    if (!response?.ok || !body) {
      const why = body?.error;
      return setState({ is: "failed", why: why === "nothing_to_read" || why === "too_many" || why === "summary_paused" ? why : "other" });
    }
    setState({ is: "done", summary: body });
    heading.current?.focus({ preventScroll: true });
    void speak(body, langNow.current, 0);
  }, [quiet, speak, tell]);

  useEffect(() => {
    langNow.current = savedLang();
    setLang(langNow.current);
    const listen = (event: MessageEvent) => {
      if (event.origin !== parent || event.source !== window.parent || event.data?.source !== "yaani-page") return;
      const { type, kind, text } = event.data as { type?: unknown; kind?: unknown; text?: unknown };
      if (type === "text" && typeof text === "string") void read({ kind: kind === "selection" ? "selection" : "page", text });
      if (type === "stop") quiet();
      if (type === "unreadable") {
        quiet();
        setState({ is: "failed", why: "nothing_to_read" });
      }
    };
    addEventListener("message", listen);
    tell({ type: "ready" });
    return () => removeEventListener("message", listen);
  }, [parent, quiet, read, tell]);

  function choose(next: SummaryLang) {
    if (next === lang) return;
    unlock();
    langNow.current = next;
    setLang(next);
    try {
      localStorage.setItem(SAVED, next);
    } catch { /* The choice then lasts only until the panel closes. */ }
    if (state.is === "done") void speak(state.summary, next, 0);
  }

  const lines = state.is === "done" ? linesIn(state.summary, lang) : [];
  const selection = state.is === "done" && state.summary.kind === "selection";
  return (
    <main className="widget summary" lang={lang}>
      <header className="bar">
        <span className="wordmark" aria-label="Yaani"><mark>yaani</mark></span>
        <div className="tongues" role="group" aria-label={t.language}>
          {SUMMARY_LANGS.map((code) => <button key={code} lang={code} aria-pressed={code === lang} onClick={() => choose(code)}>{NAMES[code]}</button>)}
        </div>
        {!parent.startsWith("chrome-extension:") && (
          <button className="icon" onClick={() => tell({ type: "close" })} aria-label={t.close} title={t.close}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
          </button>
        )}
      </header>

      {state.is === "reading" && (
        <section className="stage" role="status">
          <h1 className="ask">{t.reading.replace("{n}", state.words.toLocaleString("en-IN"))}</h1>
          <div className="scan" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          <p className="body">{t.readingSub}</p>
        </section>
      )}

      {state.is === "failed" && (
        <section className="stage">
          <p className="note" role="alert">{t.errors[state.why]}</p>
          {state.why === "other" && job.current && <button className="primary" onClick={() => { unlock(); void read(job.current!); }}>{t.again}</button>}
        </section>
      )}

      {state.is === "done" && (
        <section className="stage" key={`${turn.current > 0}${lang}`}>
          <h1 className="ask" ref={heading} tabIndex={-1}>
            {state.summary.points.length === 0 ? (selection ? t.noneSelection : t.none) : selection ? t.selection : lines.length === 1 ? t.page.one : t.page.many.replace("{n}", String(lines.length))}
          </h1>
          {state.summary.points.length === 0 && <p className="body">{selection ? t.noneSelectionSub : t.noneSub}</p>}
          {lines.length > 0 && (
            <button className="primary listen" onClick={() => { if (player.speaking) quiet(); else { unlock(); void speak(state.summary, lang, 0); } }}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{player.speaking ? <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /> : <path d="M8 5v14l11-7z" fill="currentColor" />}</svg>
              {player.speaking ? t.stop : t.listen}
            </button>
          )}
          {voiceDown && <p className="note" role="status">{t.errors.voice}</p>}
          <ol className="points">
            {lines.map(({ quote, line }, i) => (
              <li key={quote} data-now={i === active || undefined}>
                <button aria-expanded={i === active} onClick={() => { unlock(); void speak(state.summary, lang, i, i + 1); }}>
                  <strong>{line.title}</strong>
                  <span>{line.text}</span>
                </button>
                {i === active && (
                  <figure className="quote"><figcaption>{t.line}</figcaption><blockquote lang="und"><mark>{quote}</mark></blockquote></figure>
                )}
              </li>
            ))}
          </ol>
          {lines.length < state.summary.points.length && <p className="note">{t.missing}</p>}
          <Ask
            lang={lang} path="/api/v1/summary/ask" extra={() => ({ text: job.current?.text ?? "" })} sound
            onAnswer={({ quotes, line }) => { quiet(); setActive(null); if (quotes[0]) tell({ type: "quote", quote: quotes[0], title: line?.title ?? "", lang }); }}
          />
          {state.summary.partial && <p className="note">{t.partial}</p>}
          {selection && <div className="links"><button onClick={() => { unlock(); tell({ type: "read" }); }}>{t.whole}</button></div>}
        </section>
      )}

      <footer className="small">
        {state.is === "done" && <p>{t.tip}</p>}
        {lines.length > 0 && <p>{t.checked}</p>}
        <p>{t.privacy}</p>
      </footer>
    </main>
  );
}

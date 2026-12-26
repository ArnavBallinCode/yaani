"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { savedReadLang, saveLang } from "@/lib/saved-lang";
import { summaryText, type SummaryText } from "@/lib/summary-text";
import { moreText } from "@/lib/summary-text-more";
import { dirOf, hasVoice, htmlLang, isMore, LANG_NAMES, MORE_LANGS, SUMMARY_LANGS, type MoreLang, type ReadLang, type Summary, type SummaryKind, type SummaryLine } from "@/lib/summary-view";
import { PageCheck } from "./check";
import { Originals } from "./originals";
import { Ask } from "../widget/ask";
import { usePlayer } from "../widget/use-voice";


interface Job {
  readonly kind: SummaryKind;
  readonly text: string;
}
type State =
  | { readonly is: "waiting" }
  | { readonly is: "reading"; readonly words: number }
  | { readonly is: "done"; readonly summary: Summary; readonly request: number }
  | { readonly is: "failed"; readonly why: Why };

const linesIn = (summary: Summary, lang: ReadLang) => summary.points.flatMap(({ quote, lines }) => (lines[lang] ? [{ quote, line: lines[lang] }] : []));
/** True until this language has been fetched. A line that failed its checks is null, not missing. */
const isUnread = (summary: Summary, lang: ReadLang): lang is MoreLang => isMore(lang) && summary.points.some(({ lines }) => lines[lang] === undefined);

type Why = keyof SummaryText["errors"];
const whyOf = (code: string | undefined): Why => (code === "nothing_to_read" || code === "too_many" || code === "summary_paused" ? code : "other");

/** The lines in one more language, in the summary's order, or why they could not be made. */
async function linesFrom(summary: Summary, lang: MoreLang): Promise<(SummaryLine | null)[] | Why> {
  // The server always sends the English. Every other language is made from it.
  const english = summary.points.flatMap(({ lines }) => lines.en ?? []);
  const response = await fetch("/api/v1/summary/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, lines: english }) }).catch(() => null);
  const body = (await response?.json().catch(() => null)) as { lines?: (SummaryLine | null)[]; error?: string } | null | undefined;
  return response?.ok && body?.lines?.length === summary.points.length ? body.lines : whyOf(body?.error);
}
const withLines = (summary: Summary, lang: MoreLang, made: readonly (SummaryLine | null)[]): Summary =>
  ({ ...summary, points: summary.points.map((point, i) => ({ ...point, lines: { ...point.lines, [lang]: made[i] ?? null } })) });

export function SummaryPanel({ parent, pasted }: { parent: string; pasted?: boolean }) {
  const [lang, setLang] = useState<ReadLang>("en");
  const [state, setState] = useState<State>({ is: "waiting" });
  const [active, setActive] = useState<number | null>(null);
  const [voiceDown, setVoiceDown] = useState(false);
  /** The language that could not be made, and why. */
  const [failed, setFailed] = useState<{ readonly lang: MoreLang; readonly why: Why } | null>(null);
  const job = useRef<Job | null>(null);
  /** Goes up whenever something new should stop what is being read or spoken. */
  const turn = useRef(0);
  const langNow = useRef<ReadLang>("en");
  const clips = useRef(new Map<string, Promise<string | null>>());
  const heading = useRef<HTMLHeadingElement>(null);
  const player = usePlayer();
  const { play, stop, unlock } = player;
  const more = isMore(lang) ? moreText[lang] : null;
  const t = more ?? summaryText[lang as Exclude<ReadLang, MoreLang>];

  const tell = useCallback((message: Record<string, unknown>) => {
    if (window.parent !== window) window.parent.postMessage({ source: "yaani-summary", ...message }, parent);
  }, [parent]);

  const clip = useCallback((line: SummaryLine, as: ReadLang) => {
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

  const speak = useCallback(async (summary: Summary, as: ReadLang, from: number, to?: number) => {
    quiet();
    const mine = turn.current;
    setVoiceDown(false);
    const lines = linesIn(summary, as);
    // Without a voice there is nothing to wait for, so only the first line is marked. A tap marks another.
    const end = hasVoice(as) ? (to ?? lines.length) : Math.min(from + 1, lines.length);
    for (let i = from; i < end; i++) {
      const { line, quote } = lines[i]!;
      setActive(i);
      tell({ type: "quote", quote, title: line.title, lang: htmlLang(as) });
      if (!hasVoice(as)) return;
      const next = lines[i + 1];
      const url = await clip(line, as);
      if (turn.current !== mine) return;
      if (!url) return setVoiceDown(true);
      if (next && i + 1 < end) void clip(next.line, as);
      // False when the browser wants a tap first. The Listen button is there for that.
      if (!(await play([url])) || turn.current !== mine) return;
    }
  }, [clip, play, quiet, tell]);

  /** Reads the summary aloud, after translating it if this language is new. */
  const show = useCallback(async (summary: Summary, as: ReadLang) => {
    setFailed(null);
    if (!isUnread(summary, as)) return speak(summary, as, 0);
    quiet();
    setActive(null);
    const mine = turn.current;
    const from = job.current;
    const made = await linesFrom(summary, as);
    // Another page or selection was read meanwhile.
    if (job.current !== from) return;
    if (typeof made === "string") {
      if (langNow.current === as) setFailed({ lang: as, why: made });
      return;
    }
    // Two languages can be on their way at once, so each adds only its own lines.
    setState((now) => (now.is === "done" ? { ...now, summary: withLines(now.summary, as, made) } : now));
    if (turn.current === mine) void speak(withLines(summary, as, made), as, 0);
  }, [quiet, speak]);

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
      return setState({ is: "failed", why: whyOf(body?.error) });
    }
    setState({ is: "done", summary: body, request: mine });
    heading.current?.focus({ preventScroll: true });
    void show(body, langNow.current);
  }, [quiet, show, tell]);

  useEffect(() => {
    langNow.current = savedReadLang();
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

  function choose(next: ReadLang) {
    if (next === lang) return;
    unlock();
    langNow.current = next;
    setLang(next);
    saveLang(next);
    if (state.is === "done") void show(state.summary, next);
  }

  const lines = state.is === "done" ? linesIn(state.summary, lang) : [];
  const selection = state.is === "done" && state.summary.kind === "selection";
  const translating = state.is === "done" && isUnread(state.summary, lang);
  const originals = state.is === "done" && (
    <Originals key={lang} summary={state.summary} lang={lang} label={t.line} onEnglish={() => choose("en")} />
  );
  return (
    <main className="widget summary" lang={htmlLang(lang)} dir={dirOf(lang)}>
      <header className="bar" dir="ltr">
        <span className="wordmark" aria-label="Yaani"><mark>yaani</mark></span>
        <div className="tongues" role="group" aria-label={t.language}>
          {SUMMARY_LANGS.map((code) => <button key={code} lang={code} aria-pressed={code === lang} onClick={() => choose(code)}>{LANG_NAMES[code]}</button>)}
          <select aria-label={t.more} value={more ? lang : ""} data-on={more ? true : undefined} onChange={(event) => choose(event.target.value as MoreLang)}>
            <option value="" disabled hidden>{t.more}</option>
            {MORE_LANGS.map((code) => <option key={code} value={code} lang={htmlLang(code)}>{LANG_NAMES[code]}</option>)}
          </select>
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

      {translating && (
        <section className="stage">
          {failed?.lang === lang ? (
            <>
              <p className="note" role="alert">{t.errors[failed.why]}</p>
              <button className="primary" onClick={() => { unlock(); void show(state.summary, lang); }}>{t.again}</button>
              {originals}
            </>
          ) : (
            <div role="status">
              <h1 className="ask">{more?.translating}</h1>
              <div className="scan" aria-hidden="true"><i /><i /><i /><i /><i /></div>
            </div>
          )}
        </section>
      )}

      {state.is === "done" && !translating && (
        <section className="stage" key={`${state.request}${lang}`}>
          <h1 className="ask" ref={heading} tabIndex={-1}>
            {state.summary.points.length === 0 ? (selection ? t.noneSelection : t.none) : selection ? t.selection : (lines.length || state.summary.points.length) === 1 ? t.page.one : t.page.many.replace("{n}", String(lines.length || state.summary.points.length))}
          </h1>
          {state.summary.points.length === 0 && <p className="body">{selection ? t.noneSelectionSub : t.noneSub}</p>}
          {lines.length > 0 && hasVoice(lang) && (
            <button className="primary listen" onClick={() => { if (player.speaking) quiet(); else { unlock(); void speak(state.summary, lang, 0); } }}>
              <svg viewBox="0 0 24 24" aria-hidden="true">{player.speaking ? <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /> : <path d="M8 5v14l11-7z" fill="currentColor" />}</svg>
              {player.speaking ? t.stop : t.listen}
            </button>
          )}
          {lines.length > 0 && more?.noVoice && <p className="note">{more.noVoice}</p>}
          {voiceDown && <p className="note" role="status">{t.errors.voice}</p>}
          <ol className="points">
            {lines.map(({ quote, line }, i) => (
              <li key={quote} data-now={i === active || undefined}>
                <button aria-expanded={i === active} onClick={() => { unlock(); void speak(state.summary, lang, i, i + 1); }}>
                  <strong>{line.title}</strong>
                  <span>{line.text}</span>
                </button>
                {i === active && (
                  <figure className="quote"><figcaption>{t.line}</figcaption><blockquote lang="und" dir="auto"><mark>{quote}</mark></blockquote></figure>
                )}
              </li>
            ))}
          </ol>
          {lines.length < state.summary.points.length && (
            <div>
              <p className="note" role="status">{t.missing}</p>
              {originals}
            </div>
          )}
          {isMore(lang) ? <p className="note">{moreText[lang].askIn}</p> : <PageCheck points={state.summary.points} lang={lang} quiet={quiet} highlight={(quote) => {
            setActive(null);
            tell(quote ? { type: "quote", quote, title: lines.find((item) => item.quote === quote)?.line.title ?? "", lang } : { type: "clear" });
          }}>
            {(paused) => <Ask paused={paused}
              lang={lang} path="/api/v1/summary/ask" extra={() => ({ text: job.current?.text ?? "" })} sound
              onAnswer={({ quotes, line }) => { quiet(); setActive(null); if (quotes[0]) tell({ type: "quote", quote: quotes[0], title: line?.title ?? "", lang }); }}
            />}
          </PageCheck>}
          {state.summary.partial && <p className="note">{t.partial}</p>}
          {selection && <div className="links"><button onClick={() => { unlock(); tell({ type: "read" }); }}>{t.whole}</button></div>}
        </section>
      )}

      <footer className="small">
        {!pasted && state.is === "done" && <p>{t.tip}</p>}
        {lines.length > 0 && <p>{t.checked}</p>}
        <p>{t.privacy}</p>
      </footer>
    </main>
  );
}

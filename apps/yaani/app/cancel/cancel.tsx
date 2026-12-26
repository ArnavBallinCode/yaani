"use client";

import { useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from "react";
import { publicDocs } from "@yaani/core";
import { calendarFile, cancelWindows, daysLeft, lastSafeDay, type CancelWindow } from "@/lib/cancel";
import { cancelText, leftText, longDate, type CancelText } from "@/lib/cancel-text";
import { readPage } from "@/lib/loan-paper";
import { savedLang, saveLang } from "@/lib/saved-lang";
import { append, today } from "@/lib/savings";
import type { SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import { useReady } from "@/lib/use-ready";
import type { ErrorCode } from "@/lib/view";
import { Message, ToolHeader } from "../tool";

const SAMPLE = publicDocs["udaan-loan-v1"].terms;
const MAX_TERMS = 150_000;

/** Yesterday, so that the made-up loan has a few days left. */
function yesterday(): string {
  const day = new Date(`${today()}T00:00:00Z`);
  return new Date(day.getTime() - 86_400_000).toISOString().slice(0, 10);
}

export function CancelPage() {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [terms, setTerms] = useState("");
  const [isReading, setReading] = useState(false);
  const [error, setError] = useState<ErrorCode | null>(null);
  const isReady = useReady();
  const results = useRef<HTMLDivElement>(null);
  const t = cancelText[lang];
  const isSample = terms === SAMPLE;
  const windows = useMemo(() => cancelWindows(terms), [terms]);

  useEffect(() => { setLang(savedLang()); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  /** Focusing alone would centre a tall answer, and hide its first line on a phone. */
  function showResults() {
    results.current?.focus({ preventScroll: true });
    results.current?.scrollIntoView({ block: "start" });
  }

  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length === 0) return;
    setReading(true);
    setError(null);
    // One at a time, so that the pages stay in order.
    for (const file of files) {
      const reply = await readPage(file);
      if ("error" in reply) {
        setError(reply.error);
        break;
      }
      setTerms((before) => [before === SAMPLE ? "" : before.trim(), reply.text.trim()].filter(Boolean).join("\n").slice(0, MAX_TERMS));
    }
    setReading(false);
  }

  return (
    <div className="tool" lang={lang}>
      <ToolHeader lang={lang} label={t.language} disabled={!isReady} onChoose={(next) => { setLang(next); saveLang(next); }} />
      <main className="site">
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>
        <button className="link" disabled={!isReady || isReading} onClick={() => { setTerms(SAMPLE); setError(null); requestAnimationFrame(showResults); }}>{t.sample}</button>
        <section className="cancel-terms">
          <label htmlFor="terms">{t.terms}</label>
          <p className="fine" id="terms-hint">{t.hint}</p>
          <textarea id="terms" aria-describedby="terms-hint" rows={7} maxLength={MAX_TERMS} disabled={!isReady || isReading} value={terms} onChange={(event) => setTerms(event.target.value)} />
          <label className="plain pick" data-off={!isReady || isReading || undefined}>
            <input type="file" aria-label={t.add} accept="image/*,application/pdf" multiple disabled={!isReady || isReading} onChange={(event) => void addFiles(event)} />
            <span role="status">{isReading ? t.reading : t.add}</span>
          </label>
          {isSample && <p className="fine">{t.sampleNote}</p>}
          {error && <p className="note" role="alert">{errorText[lang][error]}</p>}
        </section>

        <div className="windows" ref={results} tabIndex={-1}>
          {windows.map((window) => <Window key={`${isSample}${window.quote}`} window={window} lang={lang} t={t} start={isSample ? yesterday() : ""} />)}
          {terms.trim() && !isReading && windows.length === 0 && (
            <section className="window" role="status">
              <h2>{t.none}</h2>
              <p>{t.noneSub}</p>
            </section>
          )}
        </div>
        <footer className="small"><p>{t.privacy}</p></footer>
      </main>
    </div>
  );
}

function Window({ window: { quote, days, counts, isWorking }, lang, t, start }: { window: CancelWindow; lang: SummaryLang; t: CancelText; start: string }) {
  const [date, setDate] = useState(start);
  const id = useId();
  const last = isWorking ? null : lastSafeDay({ days, counts }, date);
  const left = last === null ? null : daysLeft(last, today());
  return (
    <section className="window">
      <h2>{t.found}</h2>
      <blockquote lang="und"><mark>{quote}</mark></blockquote>
      {isWorking ? <p className="note">{t.working}</p> : (
        <div className="when">
          <label htmlFor={id}>{t[counts]}</label>
          <input id={id} type="date" value={date} min="2000-01-01" max="2099-12-31" onChange={(event) => setDate(event.target.value)} />
        </div>
      )}
      {last !== null && left !== null && (
        <>
          <div className="left" role="status">
            <strong>{leftText(lang, left)}</strong>
            <p>{(left < 0 ? t.pastSub : t.by).replace("{date}", longDate(lang, last))}</p>
            {left >= 0 && <p className="fine">{t.strict}</p>}
          </div>
          {left >= 0 && <Keep key={last} last={last} t={t} />}
        </>
      )}
      <Message title={t.ask} sub={t.askSub} text={t.message.replace("{quote}", () => quote.replace(/\s+/g, " "))} copy={t.copy} copied={t.copied} lang={lang} />
    </section>
  );
}

/** Two ways to be reminded. Both keep only the date, never the terms. */
function Keep({ last, t }: { last: string; t: CancelText }) {
  const [note, setNote] = useState<"saved" | "already" | "notSaved" | null>(null);

  function addToCalendar() {
    const file = new Blob([calendarFile(last, t.event, { id: crypto.randomUUID(), now: new Date() })], { type: "text/calendar;charset=utf-8" });
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(file), download: "yaani-cancel-by.ics" });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }
  function save() {
    try {
      setNote(append({ kind: "deadline", paise: 0, date: last }) ? "saved" : "already");
    } catch {
      setNote("notSaved");
    }
  }
  return (
    <div className="tools">
      <button className="primary" onClick={addToCalendar}>{t.calendar}</button>
      <button className="plain" onClick={save}>{t.save}</button>
      <span role="status">{note && t[note]}</span>
      {note && note !== "notSaved" && <a href="/savings">{t.records}</a>}
    </div>
  );
}

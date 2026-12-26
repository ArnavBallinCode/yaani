"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { compareText, SAMPLE_PAPER, SAMPLE_TOLD, type CompareText } from "@/lib/compare-text";
import { MAX_TOLD, type Compared, type Comparison } from "@/lib/compare-view";
import { savedLang, saveLang } from "@/lib/saved-lang";
import { paperText, readPage } from "@/lib/loan-paper";
import type { SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import { useReady } from "@/lib/use-ready";
import type { ErrorCode } from "@/lib/view";
import { LoanCostPage } from "../loan/loan";
import { ListenButton, Message, ToolHeader, useReader } from "../tool";
import { Mic } from "../widget/ask";
import { useRecorder } from "../widget/use-voice";

type Busy = "hearing" | "reading" | "comparing" | null;
type Place = "told" | "paper" | "compare";

async function post<T>(path: string, body: BodyInit, headers?: Record<string, string>): Promise<T | { error: ErrorCode }> {
  const response = await fetch(path, { method: "POST", body, ...(headers ? { headers } : {}) }).catch(() => null);
  const reply = (await response?.json().catch(() => null)) as T | { error: ErrorCode } | null | undefined;
  return response?.ok && reply ? reply : { error: reply && typeof reply === "object" && "error" in reply ? reply.error : "server" };
}
const failed = (reply: object): reply is { error: ErrorCode } => "error" in reply;
const JSON_TYPE = { "content-type": "application/json" };
const join = (before: string, more: string, by: string) => [before.trim(), more.trim()].filter(Boolean).join(by);

export function Compare() {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [told, setTold] = useState("");
  const [loan, setLoan] = useState(false);
  const [paper, setPaper] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState<{ place: Place; code: ErrorCode } | null>(null);
  const [result, setResult] = useState<Comparison | null>(null);
  const isReady = useReady();
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef<HTMLTextAreaElement>(null);
  /** Goes up when a newer request, or an edit, makes an older reply useless. */
  const run = useRef(0);
  const t = compareText[lang];
  const isSample = paper === SAMPLE_PAPER;

  useEffect(() => { setLang(savedLang()); }, []);
  useEffect(() => { if (!loan) document.documentElement.lang = lang; }, [lang, loan]);
  useEffect(() => { if (result) heading.current?.focus(); }, [result]);

  const hear = useCallback(async (audio: Blob) => {
    setBusy("hearing");
    setNotice(null);
    const form = new FormData();
    form.append("audio", audio);
    form.append("lang", lang);
    const reply = await post<{ text: string }>("/api/v1/compare/told", form);
    setBusy(null);
    if (failed(reply)) return setNotice({ place: "told", code: reply.error });
    setTold((before) => join(before, reply.text, " ").slice(0, MAX_TOLD));
  }, [lang]);
  const recorder = useRecorder(useCallback((audio: Blob) => void hear(audio), [hear]), useCallback(() => setNotice({ place: "told", code: "no_mic" }), []));

  async function addFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length === 0) return;
    setBusy("reading");
    setNotice(null);
    // One at a time, so that the pages stay in order.
    for (const file of files) {
      const reply = await readPage(file);
      if (failed(reply)) {
        setNotice({ place: "paper", code: reply.error });
        break;
      }
      setPaper((before) => join(before === SAMPLE_PAPER ? "" : before, reply.text, "\n"));
    }
    setBusy(null);
  }

  async function check(as: SummaryLang, words: string, terms: string) {
    const mine = ++run.current;
    setBusy("comparing");
    setNotice(null);
    setResult(null);
    const reply = await post<Comparison>("/api/v1/compare", JSON.stringify({ told: words, paper: terms, lang: as }), JSON_TYPE);
    if (run.current !== mine) return;
    setBusy(null);
    if (failed(reply)) return setNotice({ place: "compare", code: reply.error });
    setResult(reply);
  }

  function choose(next: SummaryLang) {
    setLang(next);
    saveLang(next);
    const words = told === SAMPLE_TOLD[lang] ? SAMPLE_TOLD[next] : told;
    setTold(words);
    if (result || busy === "comparing") void check(next, words, paper);
  }

  function edit() {
    run.current++;
    setResult(null);
    requestAnimationFrame(() => first.current?.focus());
  }

  if (loan) return <LoanCostPage initialPaper={paper} initialLang={lang} onBack={() => {
    setLoan(false);
    requestAnimationFrame(() => (result ? heading : first).current?.focus());
  }} />;

  const openLoan = !isSample && paper.trim() && (
    <button className="link" disabled={!isReady || !!busy || recorder.recording} onClick={() => { recorder.stop(false); setLoan(true); }}>{paperText[lang].open}</button>
  );
  const problem = (place: Place) => notice?.place === place && <p className="note" role="alert">{t.errors[notice.code] ?? errorText[lang][notice.code]}</p>;
  return (
    <div className="tool" lang={lang}>
      <ToolHeader lang={lang} label={t.language} disabled={!isReady || recorder.recording} onChoose={choose} />

      <main className="site">
        {result ? (
          <>
            <Results key={lang} t={t} lang={lang} result={result} heading={heading} onEdit={edit} isSample={isSample} />
            {openLoan}
          </>
        ) : busy === "comparing" ? (
          <section className="waiting" role="status">
            <h1>{t.comparing}</h1>
            <div className="scan" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          </section>
        ) : (
          <>
            <h1>{t.title}</h1>
            <p className="lead">{t.lead}</p>
            <button className="link" disabled={!isReady || busy !== null} onClick={() => { setTold(SAMPLE_TOLD[lang]); setPaper(SAMPLE_PAPER); setNotice(null); }}>{t.sample}</button>
            <div className="sides">
              <section>
                <label htmlFor="told">{t.told}</label>
                <p className="fine" id="told-hint">{t.toldHint}</p>
                <textarea id="told" ref={first} aria-describedby="told-hint" value={told} maxLength={MAX_TOLD} onChange={(event) => setTold(event.target.value)} rows={7} />
                <button className="mic" ref={recorder.meter} data-live={recorder.recording || undefined} disabled={!isReady || busy !== null} onClick={() => { setNotice(null); if (recorder.recording) recorder.stop(); else void recorder.start(); }}>
                  <span className="disc"><Mic /></span><span role="status">{recorder.recording ? t.listening : busy === "hearing" ? t.hearing : told.trim() ? t.more : t.speak}</span>
                </button>
                {problem("told")}
              </section>
              <section>
                <label htmlFor="paper">{t.paper}</label>
                <p className="fine" id="paper-hint">{t.paperHint}</p>
                <textarea id="paper" aria-describedby="paper-hint" value={paper} onChange={(event) => setPaper(event.target.value)} rows={7} />
                <label className="plain pick" data-off={!isReady || busy !== null || undefined}>
                  <input type="file" aria-label={t.add} accept="image/*,application/pdf" multiple disabled={!isReady || busy !== null} onChange={(event) => void addFiles(event)} />
                  <span role="status">{busy === "reading" ? t.reading : t.add}</span>
                </label>
                <p className="fine">{isSample ? t.sampleNote : t.cover}</p>
                {problem("paper")}
                {openLoan}
              </section>
            </div>
            <button className="primary go" disabled={!isReady || busy !== null || recorder.recording || told.trim().length < 2 || paper.trim().length < 2} onClick={() => void check(lang, told, paper)}>{t.compare}</button>
            {problem("compare")}
          </>
        )}
        <footer className="small">
          {result && result.points.length > 0 && <p>{t.checked}</p>}
          <p>{t.privacy}</p>
        </footer>
      </main>
    </div>
  );
}

interface ResultsProps {
  t: CompareText;
  lang: SummaryLang;
  result: Comparison;
  heading: React.RefObject<HTMLHeadingElement | null>;
  onEdit: () => void;
  isSample: boolean;
}

function Results({ t, lang, result: { points, partial }, heading, onEdit, isSample }: ResultsProps) {
  const { now, voiceDown, quiet, toggle } = useReader(points.map(({ line }) => line), lang);
  const count = points.filter(({ verdict }) => verdict === "different").length;
  const open = points.filter(({ verdict }) => verdict !== "same");
  const message = [
    t.message.start,
    ...open.map(({ said, quotes, verdict }, i) => `${i + 1}. ${t.message.told}: “${said}”\n${verdict === "different" ? `${t.message.paper}: “${quotes.join(" ")}”` : t.message.none}`),
  ].join("\n\n");

  if (points.length === 0) {
    return (
      <section className="results">
        <h1 ref={heading} tabIndex={-1}>{t.empty}</h1>
        <p className="lead">{t.emptySub}</p>
        <button className="primary go" onClick={onEdit}>{t.edit}</button>
      </section>
    );
  }
  return (
    <section className="results">
      <h1 ref={heading} tabIndex={-1}>{count === 0 ? (open.length ? t.unsettled : t.different.none) : count === 1 ? t.different.one : t.different.many.replace("{n}", String(count))}</h1>
      {open.length === 0 && <p className="lead">{t.noneSub}</p>}
      {isSample && <p className="fine">{t.sampleNote}</p>}
      <div className="tools">
        {points.some(({ line }) => line) && <ListenButton isOn={now !== null} onClick={toggle} listen={t.listen} stop={t.stop} />}
        <button className="link" onClick={() => { quiet(); onEdit(); }}>{t.edit}</button>
      </div>
      {voiceDown && <p className="note" role="status">{t.voiceDown}</p>}
      <ol className="promises">
        {points.map((point, i) => <Promised key={point.said + i} t={t} point={point} isNow={i === now} />)}
      </ol>
      {partial && <p className="note">{t.partial}</p>}
      {open.length > 0 && <Message title={t.ask} sub={t.askSub} text={message} copy={t.copy} copied={t.copied} lang={lang} />}
    </section>
  );
}

function Promised({ t, point: { said, verdict, quotes, line, twice }, isNow }: { t: CompareText; point: Compared; isNow: boolean }) {
  return (
    <li data-verdict={verdict} data-now={isNow || undefined}>
      <div>
        <p className="fine">{t.youWereTold}</p>
        <q>{said}</q>
      </div>
      <div>
        <p className="verdict">
          {verdict === "same" && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 6.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
          {t.verdict[verdict]}
        </p>
        {line ? <p className="says">{line.text}</p> : verdict !== "missing" && <p className="says">{t.lineOnly}</p>}
        {quotes.length > 0 && <blockquote lang="und">{quotes.map((quote) => <mark key={quote}>{quote}</mark>)}</blockquote>}
        {verdict === "missing" && <p className="fine">{quotes.length ? t.unclear : twice ? t.absentTwice : t.absent}</p>}
      </div>
    </li>
  );
}

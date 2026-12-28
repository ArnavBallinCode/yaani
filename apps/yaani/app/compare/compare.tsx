"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { askedItems, wholeItems } from "@/lib/compare-items";
import { compareText, SAMPLE_PAPER, SAMPLE_TOLD } from "@/lib/compare-text";
import { MAX_TOLD, type Comparison, type Whole } from "@/lib/compare-view";
import type { Day } from "@/lib/day";
import { savedLang, saveLang } from "@/lib/saved-lang";
import { paperText, readPage } from "@/lib/loan-paper";
import type { SummaryLang } from "@/lib/summary-view";
import { errorText } from "@/lib/ui-text";
import { useReady } from "@/lib/use-ready";
import type { ErrorCode } from "@/lib/view";
import { LoanCostPage } from "../loan/loan";
import { ToolHeader, useReader } from "../tool";
import { Mic } from "../widget/ask";
import { useRecorder } from "../widget/use-voice";
import { Results } from "./results";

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
  const [whole, setWhole] = useState<"busy" | "failed" | Whole>("busy");
  /** It explains aloud by itself, so nobody has to read, until somebody presses Stop. */
  const [isLoud, setLoud] = useState(true);
  /** When the policy started, as the person said it. It is kept only in this tab, and goes when the paper changes. */
  const [start, setStart] = useState<Day | null>(null);
  const isReady = useReady();
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef<HTMLTextAreaElement>(null);
  /** Goes up when a newer request, or an edit, makes an older reply useless. */
  const run = useRef(0);
  const t = compareText[lang];
  const isSample = paper === SAMPLE_PAPER;
  const asked = result ? askedItems(result, lang) : [];
  const rest = result && typeof whole !== "string" ? wholeItems(whole, asked, lang) : [];
  const reader = useReader([...asked, ...rest].map(({ say }) => say), lang);
  /** Where the voice begins as soon as the page shows it. */
  const [next, setNext] = useState<number | null>(null);
  /** The first part ends by asking something, and then it is the person's turn. With nothing to ask, it goes straight on to the rest. */
  async function read(from: number) {
    const isFirst = from < asked.length;
    const isHeard = await reader.listen(from, isFirst ? asked.length : undefined);
    if (isHeard && isFirst && !result?.sums) setNext(asked.length);
  }

  useEffect(() => { setLang(savedLang()); }, []);
  useEffect(() => { if (!loan) document.documentElement.lang = lang; }, [lang, loan]);
  useEffect(() => { if (result) heading.current?.focus(); }, [result]);
  useEffect(() => {
    if (next === null) return;
    setNext(null);
    void read(next);
  });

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
    reader.quiet();
    // Phones allow sound later only if it began with this tap.
    reader.unlock();
    setBusy("comparing");
    setNotice(null);
    setResult(null);
    const reply = await post<Comparison>("/api/v1/compare", JSON.stringify({ told: words, paper: terms, lang: as }), JSON_TYPE);
    if (run.current !== mine) return;
    setBusy(null);
    if (failed(reply)) return setNotice({ place: "compare", code: reply.error });
    setResult(reply);
    const isEmpty = reply.points.length + reply.answers.length === 0;
    if (isLoud && !isEmpty) setNext(0);
    void explainWhole(as, terms, isLoud && isEmpty);
  }

  /** The rest of the paper, for whoever wants it. Nobody has to ask for it, and it is read aloud by itself only if there is nothing else to say. */
  async function explainWhole(as: SummaryLang, terms: string, aloud: boolean) {
    const mine = run.current;
    setWhole("busy");
    const reply = await post<Whole>("/api/v1/compare/whole", JSON.stringify({ paper: terms, lang: as }), JSON_TYPE);
    if (run.current !== mine) return;
    setWhole(failed(reply) ? "failed" : reply);
    if (aloud) setNext(0);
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
    reader.quiet();
    setResult(null);
    setStart(null);
    requestAnimationFrame(() => first.current?.focus());
  }

  if (loan) return <LoanCostPage initialPaper={paper} initialLang={lang} onBack={() => {
    setLoan(false);
    requestAnimationFrame(() => (result ? heading : first).current?.focus());
  }} />;

  const openLoan = !isSample && paper.trim() && (
    <button className="link" disabled={!isReady || !!busy || recorder.recording} onClick={() => { recorder.stop(false); reader.quiet(); setLoan(true); }}>{paperText[lang].open}</button>
  );
  const problem = (place: Place) => notice?.place === place && <p className="note" role="alert">{t.errors[notice.code] ?? errorText[lang][notice.code]}</p>;
  return (
    <div className="tool" lang={lang}>
      <ToolHeader lang={lang} label={t.language} disabled={!isReady || recorder.recording} onChoose={choose} />

      <main className="site">
        {result ? (
          <>
            <Results lang={lang} result={result} asked={asked} whole={rest} wholeIs={typeof whole === "string" ? whole : "ready"} told={told} paper={paper} voice={{ ...reader, read: (from) => void read(from), goOn: () => { if (isLoud) setNext(asked.length); } }} onLoud={setLoud} heading={heading} onEdit={edit} onRetry={() => void explainWhole(lang, paper, false)} isSample={isSample} start={start} onStart={setStart} />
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
          {result && <p>{t.checked}</p>}
          <p>{t.privacy}</p>
        </footer>
      </main>
    </div>
  );
}

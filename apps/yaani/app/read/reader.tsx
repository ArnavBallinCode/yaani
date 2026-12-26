"use client";

import { useEffect, useRef, useState } from "react";
import { publicDocs } from "@yaani/core";
import { readPage } from "@/lib/loan-paper";
import { loanExample, readText } from "@/lib/read-text";
import { savedReadLang } from "@/lib/saved-lang";
import { dirOf, htmlLang, READ_LANGS, type ReadLang } from "@/lib/summary-view";
import type { ErrorCode } from "@/lib/view";
import { AskTab } from "../ask-tab";
import { LangPick } from "../langs";
import { Menu } from "../menu";
import { FilePick } from "../tool";

const sample = publicDocs["udaan-loan-v1"];

export function Reader({ limit }: { limit: number }) {
  const [lang, setLang] = useState<ReadLang>("en");
  const [text, setText] = useState("");
  const [reading, setReading] = useState(false);
  const [isAdding, setAdding] = useState(false);
  const [badFile, setBadFile] = useState<ErrorCode | null>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const exampleLabel = useRef<HTMLSpanElement>(null);
  const t = readText[lang];
  const terms = text.trim();
  const tooLong = terms.length > limit;
  const isExample = terms === sample.terms;
  const [loadExample, fictional] = loanExample[lang];
  const label = <span ref={exampleLabel} tabIndex={-1} className="sample-label">{fictional} · <bdi lang="en">{sample.company}</bdi></span>;

  useEffect(() => {
    setLang(savedReadLang());
    // Only prefill the known example. The user still decides whether to send it.
    if (new URLSearchParams(location.search).get("sample") === "1") setText((before) => before || sample.terms);
  }, []);

  useEffect(() => {
    const panel = frame.current;
    if (!reading || !panel) return;
    const origin = location.origin;
    let sent = false;
    function receive(event: MessageEvent) {
      if (event.origin !== origin || !panel?.contentWindow || event.source !== panel.contentWindow || event.data?.source !== "yaani-summary") return;
      if (event.data.type === "ready" && !sent) {
        sent = true;
        panel.contentWindow.postMessage({ source: "yaani-page", type: "text", kind: "page", text: terms }, origin);
      }
      if (event.data.type === "close") setReading(false);
    }
    function syncLanguage() { setLang(savedReadLang()); }
    window.addEventListener("storage", syncLanguage);
    window.addEventListener("message", receive);
    panel.src = "/summary?" + new URLSearchParams({ o: origin, pasted: "1" });
    panel.focus();
    return () => {
      window.removeEventListener("message", receive);
      window.removeEventListener("storage", syncLanguage);
      input.current?.focus();
    };
  }, [reading, terms]);

  /** A photo's words go under what is already there, where the person can check them first. */
  async function add(file: File) {
    setAdding(true);
    setBadFile(null);
    const page = await readPage(file);
    setAdding(false);
    if ("error" in page) setBadFile(page.error);
    else setText((before) => [before.trimEnd(), page.text].filter(Boolean).join("\n"));
  }

  function clear() {
    setReading(false);
    setBadFile(null);
    setText("");
    input.current?.focus();
  }

  return (
    <div className="tool reader" lang={htmlLang(lang)} dir={dirOf(lang)}>
      {reading ? (
        <main className="review">
          <div className="tools">
            <button className="link" onClick={() => setReading(false)}>{t.edit}</button>
            <button className="link" onClick={clear}>{t.clear}</button>
            {isExample && label}
          </div>
          <iframe ref={frame} title={t.go} allow="autoplay; microphone" />
        </main>
      ) : (
        <>
          <header className="site nav" dir="ltr">
            <AskTab lang={lang} langs={READ_LANGS} onChoose={setLang} />
            <a className="wordmark" href="/" aria-label="Yaani"><mark>yaani</mark></a>
            <LangPick lang={lang} label={t.language} onChoose={setLang} />
            <Menu lang={lang} />
          </header>
          <main className="site">
            <h1>{t.title}</h1>
            <p className="lead">{t.lead}</p>
            <div className="loan-paper">
              <div className="tools">
                <label htmlFor="terms">{t.label}</label>
                {isExample && label}
                {!text && <button type="button" className="link" disabled={isAdding} onClick={() => {
                  setBadFile(null);
                  setText(sample.terms);
                  // Announce what was loaded without opening the phone keyboard.
                  requestAnimationFrame(() => exampleLabel.current?.focus());
                }}>{loadExample}</button>}
              </div>
              <p id="privacy">{t.privacy}</p>
              <textarea id="terms" dir="auto" ref={input} rows={7} autoComplete="off" spellCheck={false} aria-describedby="privacy" value={text} onChange={(event) => setText(event.target.value)} />
              {!isExample && <FilePick label={t.add} reading={t.reading} isReading={isAdding} disabled={isAdding} onPick={(file) => void add(file)} />}
              {badFile && <p className="note" role="alert">{t.errors[badFile] ?? t.errors.server}</p>}
              {tooLong && <p className="note" role="alert">{t.long}</p>}
              <div className="tools">
                <button className="primary go" disabled={!terms || tooLong || isAdding} onClick={() => setReading(true)}>{t.go}</button>
                {text && <button className="link" onClick={clear}>{t.clear}</button>}
              </div>
            </div>
          </main>
        </>
      )}
    </div>
  );
}

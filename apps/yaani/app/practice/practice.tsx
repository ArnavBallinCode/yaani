"use client";

import { useEffect, useRef, useState } from "react";
import { ownOfferText } from "@/lib/own-offer-text";
import { staysHere } from "@/lib/practice-agent";
import { practiceCallText } from "@/lib/practice-call-text";
import { practiceFor, type Choice } from "@/lib/practices";
import { savedLang, saveLang } from "@/lib/saved-lang";
import { situationText } from "@/lib/situation-text";
import { SITUATIONS } from "@/lib/situations";
import type { SummaryLang } from "@/lib/summary-view";
import { useReady } from "@/lib/use-ready";
import { ToolHeader } from "../tool";
import { OwnOffer } from "./own-offer";
import { Result } from "./result";
import { Finds, Reply, Talk } from "./talk";
import { useCall, type Said } from "./use-call";
import { useReadings } from "./use-readings";

const KINDS = ["sample", ...SITUATIONS, "own"] as const;

export function PracticeCall() {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [mode, setMode] = useState<"typing" | "offer" | "voice" | "result">("typing");
  const [isOpen, setOpen] = useState(false);
  /** Everything after the agent's greeting. */
  const [said, setSaid] = useState<readonly Said[]>([]);
  const [isThinking, setThinking] = useState(false);
  const [paper, setPaper] = useState("");
  const [choice, setChoice] = useState<Choice>({ kind: "sample" });
  const isReady = useReady();
  const top = useRef<HTMLDivElement>(null);
  const shown = useRef(mode);
  const talk = useRef(0);
  const { readings, isReading, read, forget } = useReadings();
  const call = useCall((line) => {
    setSaid((before) => [...before, line]);
    if (line.who === "you") void read("sample", line.text);
  });
  const t = practiceCallText[lang];
  const situation = situationText[lang];
  const practice = practiceFor(lang, choice);
  const yours = said.filter(({ who }) => who === "you").map(({ text }) => text);
  // The newest line counts once the agent has answered it.
  const heard = practice.asks.map((ask) => ask.hear(isThinking ? yours.slice(0, -1) : yours, readings));
  const found = heard.map(({ asked }) => asked.length > 0);
  const isStarted = said.length > 0;

  useEffect(() => {
    setLang(savedLang());
  }, []);
  useEffect(() => {
    if (mode !== "typing") return;
    const controller = new AbortController();
    fetch("/api/v1/practice", { signal: controller.signal })
      .then((r) => r.ok ? r.json() : null)
      .then((body) => { if (!controller.signal.aborted) setOpen(body?.isOpen === true); })
      .catch(() => { if (!controller.signal.aborted) setOpen(false); });
    return () => controller.abort();
  }, [mode]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    if (call.stage === "done") setMode("result");
    if (call.problem) setMode("typing");
  }, [call.stage, call.problem]);
  useEffect(() => {
    if (shown.current === mode) return;
    shown.current = mode;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }, [mode]);

  function begin(next: Choice) {
    talk.current++;
    call.reset();
    forget();
    setThinking(false);
    setSaid([]);
    setChoice(next);
  }
  function pick(kind: Choice["kind"]) {
    if (kind === "own") return setMode("offer");
    begin({ kind });
  }
  function ring() {
    begin({ kind: "sample" });
    setMode("voice");
    void call.start(lang);
  }
  async function answer(text: string) {
    const mine = talk.current;
    const before = [practice.greeting, ...said.filter(({ who }) => who === "lender").map((line) => line.text)];
    const soFar: readonly Said[] = [...said, { who: "you", text }];
    setSaid(soFar);
    setThinking(true);
    const reading = await read(choice.kind, text);
    if (talk.current !== mine) return;
    setThinking(false);
    setSaid([...soFar, { who: "lender", text: practice.reply(text, before, reading) }]);
  }

  return (
    <div className="tool" lang={lang}>
      <ToolHeader lang={lang} label={t.language} disabled={!isReady || mode === "voice" || mode === "typing" && isStarted} onChoose={(next) => { setLang(next); saveLang(next); }} />
      <main className="site">
        <h1>{t.title}</h1>
        {mode !== "result" && <p className="lead">{t.lead}</p>}
        <div className="practice-call" ref={top} tabIndex={-1}>
          {mode === "typing" && (
            <>
              {call.problem && <p className="note" role="alert">{call.problem === "mic" ? t.noMic : t.closed}</p>}
              {!isStarted && (
                <label className="which">
                  <span>{situation.pick}</span>
                  <select value={choice.kind} disabled={!isReady} onChange={(event) => pick(event.target.value as Choice["kind"])}>
                    {KINDS.map((kind) => <option key={kind} value={kind}>{kind === "sample" ? situation.personal : kind === "own" ? ownOfferText[lang].open : situation.name[kind]}</option>)}
                  </select>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </label>
              )}
              <Talk said={[{ who: "lender", text: practice.greeting }, ...said]} isThinking={isThinking} t={t} />
              <Finds practice={practice} found={found} t={t} />
              <Reply t={t} isOver={said.at(-1)?.text === practice.bye} isWaiting={isThinking} isReady={isReady} isDone={found.every(Boolean)} canFinish={isStarted}
                onSend={(text) => { void answer(text); }} onFinish={() => setMode("result")} />
              {!isStarted && isOpen && (
                <div className="by-voice">
                  <button className="link" disabled={!isReady} onClick={ring}>{t.call}</button>
                  <p className="fine">{t.recorded}</p>
                </div>
              )}
              <p className="fine">{t.reads}</p>
            </>
          )}
          {mode === "offer" && <OwnOffer lang={lang} paper={paper} onPaper={setPaper} onStart={(offer) => { begin({ kind: "own", offer }); setMode("typing"); }} onBack={() => setMode("typing")} />}
          {mode === "voice" && (
            <>
              <div className="on-call">
                <p role="status">{call.stage === "on" ? t.lender : t.calling}</p>
                <strong aria-hidden="true">{t.left.replace("{n}", String(call.left))}</strong>
                <button className="primary hang-up" onClick={call.stop}>{t.hangUp}</button>
              </div>
              {/* Sarvam sends no text for the greeting, so the page would stay blank until somebody spoke. */}
              {call.stage === "on" && !isStarted && <p className="cut-in">{t.cutIn}</p>}
              <Talk said={said} t={t} />
            </>
          )}
          {mode === "result" && <Result lang={lang} practice={practice} heard={heard} judge={isReading || yours.length === 0 ? null : yours.every((line) => staysHere(line) || readings.has(line)) ? "prism" : "words"} onAgain={() => { begin(choice); setMode("typing"); }} />}
        </div>
        <footer className="small">{(mode === "offer" ? [ownOfferText[lang].made] : mode === "result" ? practice.made : practice.made.slice(0, 1)).map((line) => <p key={line}>{line}</p>)}</footer>
      </main>
    </div>
  );
}

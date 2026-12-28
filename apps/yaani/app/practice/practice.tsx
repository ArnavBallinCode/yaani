"use client";

import { Fragment, useEffect, useRef, useState, type FormEvent } from "react";
import { ownOfferText } from "@/lib/own-offer-text";
import type { Heard } from "@/lib/practice-asked";
import { practiceCallText, type PracticeCallText } from "@/lib/practice-call-text";
import { practiceFor, type Choice, type Practice } from "@/lib/practices";
import { savedLang, saveLang } from "@/lib/saved-lang";
import { situationText } from "@/lib/situation-text";
import { SITUATIONS } from "@/lib/situations";
import type { SummaryLang } from "@/lib/summary-view";
import { useReady } from "@/lib/use-ready";
import { ToolHeader } from "../tool";
import { OwnOffer } from "./own-offer";
import { useCall, type Said } from "./use-call";

const MAX_LINE = 300;

export function PracticeCall() {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [mode, setMode] = useState<"choose" | "offer" | "typing" | "voice" | "result">("choose");
  const [isOpen, setOpen] = useState<boolean | null>(null);
  const [said, setSaid] = useState<readonly Said[]>([]);
  const [paper, setPaper] = useState("");
  const [choice, setChoice] = useState<Choice>({ kind: "sample" });
  const isReady = useReady();
  const top = useRef<HTMLDivElement>(null);
  const call = useCall((line) => setSaid((before) => [...before, line]));
  const t = practiceCallText[lang];
  const own = ownOfferText[lang];
  const situation = situationText[lang];
  const practice = practiceFor(lang, choice);

  useEffect(() => {
    setLang(savedLang());
  }, []);
  useEffect(() => {
    if (mode !== "choose") {
      setOpen(null);
      return;
    }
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
    if (call.problem) setMode("choose");
  }, [call.stage, call.problem]);
  useEffect(() => {
    if (mode !== "result") return;
    top.current?.focus({ preventScroll: true });
    top.current?.scrollIntoView({ block: "start" });
  }, [mode]);

  function type(next: Choice) {
    call.reset();
    setChoice(next);
    setSaid([{ who: "lender", text: practiceFor(lang, next).greeting }]);
    setMode("typing");
  }
  function ring() {
    setChoice({ kind: "sample" });
    setSaid([]);
    setMode("voice");
    void call.start(lang);
  }
  function answer(text: string) {
    const before = said.filter(({ who }) => who === "lender").map((line) => line.text);
    setSaid([...said, { who: "you", text }, { who: "lender", text: practice.reply(text, before) }]);
  }

  return (
    <div className="tool" lang={lang}>
      <ToolHeader lang={lang} label={t.language} disabled={!isReady || mode === "typing" || mode === "voice"} onChoose={(next) => { setLang(next); saveLang(next); }} />
      <main className="site">
        <h1>{t.title}</h1>
        <p className="lead">{t.lead}</p>
        <div className="practice-call" ref={top} tabIndex={-1}>
          {mode === "choose" && (
            <section className="ways-in">
              {call.problem && <p className="note" role="alert">{call.problem === "mic" ? t.noMic : t.closed}</p>}
              {isOpen ? (
                <div>
                  <button className="primary" disabled={!isReady} onClick={ring}>{t.call}</button>
                  <p className="fine">{t.recorded}</p>
                </div>
              ) : isOpen === false && !call.problem && <p className="fine">{t.closed}</p>}
              <div>
                <h2>{t.type}</h2>
                <p>{situation.pick}</p>
                <ul className="offers-list">
                  {(["sample", ...SITUATIONS] as const).map((kind) => {
                    const [name, about] = kind === "sample" ? situation.personal : situation.name[kind];
                    return <li key={kind}><button disabled={!isReady} onClick={() => type({ kind })}>{name}</button><p>{about}</p></li>;
                  })}
                  <li><button disabled={!isReady} onClick={() => { call.reset(); setMode("offer"); }}>{own.open}</button><p>{own.openSub}</p></li>
                </ul>
                <p className="fine">{t.typeSub}</p>
              </div>
            </section>
          )}
          {mode === "offer" && <OwnOffer lang={lang} paper={paper} onPaper={setPaper} onStart={(offer) => type({ kind: "own", offer })} onBack={() => setMode("choose")} />}
          {mode === "voice" && (
            <div className="on-call">
              <p role="status">{call.stage === "on" ? t.lender : t.calling}</p>
              <strong aria-hidden="true">{t.left.replace("{n}", String(call.left))}</strong>
              <button className="primary hang-up" onClick={call.stop}>{t.hangUp}</button>
            </div>
          )}
          {/* Sarvam sends no text for the greeting, so the page would stay blank until somebody spoke. */}
          {mode === "voice" && call.stage === "on" && said.length === 0 && <p className="cut-in">{t.cutIn}</p>}
          {(mode === "voice" || mode === "typing") && <Talk said={said} t={t} />}
          {mode === "typing" && <Reply t={t} isOver={said.at(-1)?.text === practice.bye} onSend={answer} onFinish={() => setMode("result")} />}
          {mode === "result" && <Result said={said} lang={lang} practice={practice} onAgain={() => { call.reset(); setSaid([]); setMode(choice.kind === "own" ? "offer" : "choose"); }} />}
        </div>
        <footer className="small">{(mode === "offer" ? [own.made] : mode === "typing" || mode === "result" ? practice.made : [t.made]).map((line) => <p key={line}>{line}</p>)}</footer>
      </main>
    </div>
  );
}

function Talk({ said, t }: { said: readonly Said[]; t: PracticeCallText }) {
  const last = useRef<HTMLLIElement>(null);
  useEffect(() => { if (said.length > 1) last.current?.scrollIntoView({ block: "nearest" }); }, [said.length]);
  return (
    <ol className="talk" aria-live="polite">
      {said.map(({ who, text }, i) => <li key={i} data-who={who} ref={i === said.length - 1 ? last : undefined}><span>{t[who]}</span><p>{text}</p></li>)}
    </ol>
  );
}

function Reply({ t, isOver, onSend, onFinish }: { t: PracticeCallText; isOver: boolean; onSend: (text: string) => void; onFinish: () => void }) {
  const [text, setText] = useState("");
  function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  }
  // The agent has hung up, so there's nobody to answer.
  if (isOver) return <button className="primary over" autoFocus onClick={onFinish}>{t.finish}</button>;
  return (
    <>
      <form className="say" onSubmit={send}>
        <label htmlFor="say">{t.say}</label>
        <div>
          <input id="say" autoFocus autoComplete="off" maxLength={MAX_LINE} value={text} onChange={(event) => setText(event.target.value)} />
          <button className="primary">{t.send}</button>
        </div>
      </form>
      <button className="link" onClick={onFinish}>{t.finish}</button>
    </>
  );
}

/** What the person said about one cost, in their own words, and how to ask outright when they didn't. */
function Yours({ heard: { asked, near }, example, t }: { heard: Heard; example: string; t: PracticeCallText }) {
  const quotes = (lines: readonly string[]) => lines.map((line) => <Fragment key={line}> <q>{line}</q></Fragment>);
  if (asked.length > 0) return <p>{asked.length > 1 ? t.parts : t.asked}{quotes(asked)}</p>;
  if (near.length === 0) return <p>{t.missed} “{example}”</p>;
  return <><p className="near"><strong>{t.near}</strong>{quotes(near)}</p><p>{t.straight} “{example}”</p></>;
}

function Result({ said, lang, practice, onAgain }: { said: readonly Said[]; lang: SummaryLang; practice: Practice; onAgain: () => void }) {
  const t = practiceCallText[lang];
  const yours = said.filter(({ who }) => who === "you").map(({ text }) => text);
  const asks = practice.asks.map((ask) => ({ ...ask, heard: ask.hear(yours) }));
  return (
    <section className="found-out">
      <h2>{t.result}</h2>
      <p className="lead">{practice.count.replace("{n}", String(asks.filter(({ heard }) => heard.asked.length > 0).length))}</p>
      <ul>
        {asks.map(({ id, name, example, heard, paper }) => (
          <li key={id} data-asked={heard.asked.length > 0 || undefined}>
            <h3>{name}</h3>
            <Yours heard={heard} example={example} t={t} />
            {paper ? (
              <blockquote>
                <span>{paper.from}</span>
                {paper.amount && <strong>{paper.amount}</strong>}
                {paper.lines.map((line) => <div key={line}><mark>{line.trim()}</mark></div>)}
              </blockquote>
            ) : <p className="not-shown">{ownOfferText[lang].missing}</p>}
          </li>
        ))}
      </ul>
      {practice.rule && <p className="rule">{practice.rule.text} <a href={practice.rule.href} target="_blank" rel="noreferrer">{situationText[lang].source}</a></p>}
      <p className="fine">{t.unsure}</p>
      <p><strong>{t.real}</strong></p>
      <button className="primary" onClick={onAgain}>{t.again}</button>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { money, ownGreeting, ownReplies, type Fact, type Offer } from "@/lib/own-offer";
import { ownOfferText } from "@/lib/own-offer-text";
import { ASKS, heard, lenderReply, SAMPLE_LINES } from "@/lib/practice-call";
import { practiceCallText, type PracticeCallText } from "@/lib/practice-call-text";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import { useReady } from "@/lib/use-ready";
import { ToolHeader } from "../tool";
import { OwnOffer } from "./own-offer";
import { useCall, type Said } from "./use-call";

const MAX_LINE = 300;

export function PracticeCall() {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [mode, setMode] = useState<"choose" | "offer" | "typing" | "voice" | "result">("choose");
  const [isOpen, setOpen] = useState(false);
  const [said, setSaid] = useState<readonly Said[]>([]);
  const [paper, setPaper] = useState("");
  /** The person's own offer, or null while they practise with the sample. */
  const [offer, setOffer] = useState<Offer | null>(null);
  const isReady = useReady();
  const top = useRef<HTMLDivElement>(null);
  const call = useCall((line) => setSaid((before) => [...before, line]));
  const t = practiceCallText[lang];
  const own = ownOfferText[lang];

  useEffect(() => {
    setLang(savedLang());
    fetch("/api/v1/practice").then((r) => r.json()).then((body: { isOpen?: unknown }) => setOpen(body.isOpen === true), () => {});
  }, []);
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

  function type(withOffer: Offer | null) {
    call.reset();
    setOffer(withOffer);
    setSaid([{ who: "lender", text: withOffer ? ownGreeting(lang, withOffer) : t.greeting }]);
    setMode("typing");
  }
  function ring() {
    setOffer(null);
    setSaid([]);
    setMode("voice");
    void call.start(lang);
  }
  function answer(text: string) {
    const turn = said.filter(({ who }) => who === "you").length;
    setSaid([...said, { who: "you", text }, { who: "lender", text: lenderReply(lang, text, turn, offer ? ownReplies(lang, offer) : undefined) }]);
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
              ) : !call.problem && <p className="fine">{t.closed}</p>}
              <div>
                <button className={isOpen ? "plain" : "primary"} disabled={!isReady} onClick={() => type(null)}>{t.type}</button>
                <p className="fine">{t.typeSub}</p>
              </div>
              <div>
                <button className="plain" disabled={!isReady} onClick={() => { call.reset(); setMode("offer"); }}>{own.open}</button>
                <p className="fine">{own.openSub}</p>
              </div>
            </section>
          )}
          {mode === "offer" && <OwnOffer lang={lang} paper={paper} onPaper={setPaper} onStart={type} onBack={() => setMode("choose")} />}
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
          {mode === "typing" && <Reply t={t} onSend={answer} onFinish={() => setMode("result")} />}
          {mode === "result" && <Result said={said} lang={lang} offer={offer} onAgain={() => { call.reset(); setSaid([]); setMode(offer ? "offer" : "choose"); }} />}
        </div>
        <footer className="small"><p>{offer && (mode === "typing" || mode === "result") || mode === "offer" ? own.made : t.made}</p></footer>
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

function Reply({ t, onSend, onFinish }: { t: PracticeCallText; onSend: (text: string) => void; onFinish: () => void }) {
  const [text, setText] = useState("");
  function send(event: FormEvent) {
    event.preventDefault();
    if (!text.trim()) return;
    onSend(text.trim());
    setText("");
  }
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

function Result({ said, lang, offer, onAgain }: { said: readonly Said[]; lang: SummaryLang; offer: Offer | null; onAgain: () => void }) {
  const t = practiceCallText[lang];
  const found = heard(said.filter(({ who }) => who === "you").map(({ text }) => text));
  return (
    <section className="found-out">
      <h2>{t.result}</h2>
      <p className="lead">{(offer ? ownOfferText[lang].count : t.count).replace("{n}", String(ASKS.filter((id) => found[id] !== null).length))}</p>
      <ul>
        {ASKS.map((id) => (
          <li key={id} data-asked={found[id] !== null || undefined}>
            <h3>{t.name[id]}</h3>
            <p>{found[id] === null ? `${t.missed} ${t.try[id]}` : <>{t.asked} <q>{found[id]}</q></>}</p>
            {offer ? <OwnLines lang={lang} fact={offer.facts[id]} /> : <blockquote><span>{t.paper}</span><div lang="en"><mark>{SAMPLE_LINES[id]}</mark></div></blockquote>}
          </li>
        ))}
      </ul>
      <p className="fine">{t.unsure}</p>
      <p><strong>{t.real}</strong></p>
      <button className="primary" onClick={onAgain}>{t.again}</button>
    </section>
  );
}

/** The figure and the lines of their own paper that it came from, or what to do when the paper doesn't show it. */
function OwnLines({ lang, fact }: { lang: SummaryLang; fact: Fact | null }) {
  const t = ownOfferText[lang];
  if (!fact) return <p className="not-shown">{t.missing}</p>;
  return <blockquote><span>{t.from}</span><strong>{fact.sum && `${fact.sum} = `}{money(fact.amount)}</strong>{fact.lines.map((line) => <div key={line}><mark>{line.trim()}</mark></div>)}</blockquote>;
}

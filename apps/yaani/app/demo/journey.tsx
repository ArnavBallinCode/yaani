"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { loanText } from "@/lib/loan-text";
import { practiceCallText } from "@/lib/practice-call-text";
import { practiceFor } from "@/lib/practices";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import type { walkthrough } from "@/lib/walkthrough";
import { OpeningCheck } from "../opening";
import { ToolHeader } from "../tool";
import { CourseArt } from "./course-art";
import { journeyText } from "./journey-text";

type Example = ReturnType<typeof walkthrough>;

export function Journey({ examples, children }: { examples: Record<SummaryLang, Example>; children: ReactNode }) {
  const [lang, choose] = useState<SummaryLang>("en");
  const [run, reset] = useState(0);
  useEffect(() => choose(savedLang()), []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <div className="tool journey" lang={lang}>
      <ToolHeader lang={lang} label={loanText[lang].language} disabled={false} onChoose={next => { saveLang(next); choose(next); }} />
      <Tour key={run} lang={lang} demo={examples[lang]} run={run} restart={() => reset(run + 1)}>
        {children}
      </Tour>
    </div>
  );
}

function Source({ label, text }: { label: string; text: string }) {
  return (
    <figure className="tour-source">
      <figcaption>{label}</figcaption>
      <blockquote lang="en">
        {text.split(/((?:Rs\. |₹)\d+(?:,\d+)*)/).map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part)}
      </blockquote>
    </figure>
  );
}

function Recording({ lang, text }: { lang: SummaryLang; text: ReturnType<typeof journeyText> }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const player = audio.current;
    return () => player?.pause();
  }, []);
  return (
    <figure className="tour-recording">
      <audio ref={audio} controls preload="metadata" aria-label={loanText[lang].listen} src={`/demo/hear/${lang}`}
        onError={() => fail(true)} onLoadedMetadata={() => fail(false)} />
      <figcaption className="fine">{text.recorded}</figcaption>
      {failed && <p role="alert">{loanText[lang].voiceDown}{" "}
        <button type="button" className="link" onClick={() => { audio.current?.focus(); audio.current?.load(); }}>{text.retryAudio}</button>
      </p>}
    </figure>
  );
}

function Tour({ lang, demo, run, restart, children }: {
  lang: SummaryLang; demo: Example; run: number; restart: () => void; children: ReactNode;
}) {
  const [step, go] = useState(0);
  const [solved, solve] = useState(false);
  const [pick, select] = useState("");
  const [question, edit] = useState("");
  const [last, ask] = useState<{ line: string; said: readonly string[]; reply: string }>();
  const t = journeyText(lang, demo);
  const current = t.steps[step]!;
  const call = practiceCallText[lang];
  const agent = practiceFor(lang, { kind: "sample" });
  const title = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!step && !run) return;
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step, run]);
  useEffect(() => {
    // Keep focus on the answer and bring the newly available action into view on a phone.
    const message = feedback.current;
    message?.focus();
    // An expanded agreement or a long typed question can separate these by more than a screen.
    const action = next.current;
    if (action && (!message || action.getBoundingClientRect().bottom - message.getBoundingClientRect().top < innerHeight - 80)) {
      action.scrollIntoView({ block: "nearest" });
    }
  }, [solved, pick, last]);

  const done = step === t.steps.length - 1;
  const advance = step === 0 ? solved : step === 2 ? !!pick : step === 3 ? !!last : !done;
  const sources = agent.asks.filter(item => last && item.hear([last.line]).asked.length > 0);
  function send(line: string) {
    const said = last ? [...last.said, last.reply] : [];
    ask({ line, said, reply: agent.reply(line, said) });
  }
  const offers = useRef<HTMLDivElement>(null);
  function compareAgain() {
    select("");
    requestAnimationFrame(() => offers.current?.querySelector("button")?.focus());
  }
  return (
    <main className="site tour" lang={lang}>
      <div className="tour-bar">
        <a className="all-examples" href="/#examples"><span aria-hidden="true">←</span> {t.examples}</a>
        <span>{t.mode}</span>
        <a href="/demo/loan">{t.live} <span aria-hidden="true">→</span></a>
      </div>

      <div className="tour-progress">
        <ol className="tour-stages" aria-label={t.name}>
          {t.steps.map((item, i) => (
            <li key={i} data-on={i < step || undefined} aria-current={i === step ? "step" : undefined}>
              <span aria-hidden="true">{i < step ? "✓" : i + 1}</span>
              <b>{item.label}</b>
            </li>
          ))}
        </ol>
        <span id="tour-position">{t.progress(step + 1, t.steps.length)}</span>
      </div>
      <div className="tour-intro">
        <strong className="tour-context">{t.name}<span> · {current.label}</span></strong>
        <h1 ref={title} tabIndex={-1} aria-describedby="tour-position">
          {current.title.split(/(₹[\d,]+)/).map((part, i) => i % 2 ? <span className="tour-amount" key={i}>{part}</span> : part)}
        </h1>
        <p className="lead">{current.lead}</p>
        {step === 0 && <>
          <CourseArt />
          <a href="/demo/agreement">{{ en: "Open the full loan agreement", hi: "लोन का पूरा समझौता खोलें", mr: "संपूर्ण कर्ज करार उघडा" }[lang]} →</a>
        </>}
        {step === 1 && <Recording key={lang} lang={lang} text={t} />}
        {step === 1 && <a href="/demo/reminder" target="_blank" rel="noopener">{t.reminder} ↗</a>}
        {step === 3 && <p className="fine">{call.typeSub}</p>}
        {done && <a href="/read" className="tour-own">{t.check} <span aria-hidden="true">→</span></a>}
      </div>

      <div className="tour-sheet" onClick={({ target, currentTarget }) => {
        // On a short phone even “yes” can leave the new lock explanation below the screen.
        if (step === 0 && !solved && target instanceof Element && target.closest("button")) {
          requestAnimationFrame(() => currentTarget.scrollIntoView({ block: "nearest" }));
        }
      }}>
        {step === 0 && <>
          <p className="label tour-line">
            <svg width="20" height="22" viewBox="0 0 20 22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 1h9l5 5v15H3zM12 1v6h5M6 11h8m-8 4h6"/>
            </svg>
            {demo.sources.fee.label}
          </p>
          <OpeningCheck lang={lang} onSolved={() => solve(true)} />
        </>}
        {step === 1 && <>
          <Source {...demo.sources.amount} />
          <Source {...demo.sources.fee} />
          <strong className="tour-sum">{demo.borrowed} − {demo.fee} = {demo.received}</strong>
        </>}
        {(step === 2 || done) && <>
          {!pick && <p className="label">{t.payments}</p>}
          {pick && !done && <div className="tour-verdict" tabIndex={-1} ref={feedback} role="status">
            <p>{t.picked(pick)}</p>
            <strong>{demo.conclusion}</strong>
          </div>}
          <div className="tour-offers" ref={offers}>
            {demo.schedules.map((schedule, i) => {
              const letter = i ? "B" : "A";
              return pick ? <div key={letter} data-cheaper={letter === demo.cheaper || undefined}>
                <div className="offer-result">
                  <span className="offer-letter">{letter}</span>
                  <strong>{schedule.monthly} = {schedule.paid}</strong>
                  {letter === demo.cheaper && <span className="lower-cost">✓ {t.cheaper}</span>}
                </div>
                <p>{loanText[lang].rows.cost}</p>
                <p>{schedule.cost}</p>
              </div> : <button key={letter} className="plain" onClick={() => select(letter)}>
                <span className="offer-letter">{letter}</span> {schedule.monthly} <span aria-hidden="true">→</span>
              </button>;
            })}
          </div>
          {pick && !done && <button type="button" className="link tour-repeat" onClick={compareAgain}>{t.tryAnother}</button>}
          <details>
            <summary>{t.sources}</summary>
            {Object.values(demo.sources).map(source => <Source key={source.label} {...source} />)}
          </details>
        </>}
        {step === 3 && <>
          <p className="label">{t.agent}</p>
          <p className="tour-greeting">{agent.greeting}</p>
          <div className="tools">{agent.asks.map(item =>
            <button key={item.id} type="button" className="plain" onClick={() => send(item.example)}>{item.example}</button>
          )}</div>
          <form className="tour-ask" onSubmit={event => {
            event.preventDefault();
            if (question.trim()) { send(question.trim()); edit(""); }
          }}>
            <label htmlFor="ask-agent">{call.say}</label>
            <input id="ask-agent" autoComplete="off" maxLength={300} value={question} onChange={event => edit(event.target.value)} />
            <button className="primary" disabled={!question.trim()}>{call.send}</button>
          </form>
          {last && <div className="tour-reply" ref={feedback} tabIndex={-1} role="status">
            <p>{call.you} · {last.line}</p>
            <strong>{call.lender} · {last.reply}</strong>
            {sources.map(item => item.paper?.lines.map(text =>
              <Source key={text} label={item.id === "total" ? demo.sources.repayment.label : demo.sources.fee.label} text={text} />
            ))}
            {!sources.length && <p>{call.unsure}</p>}
          </div>}
        </>}
        {advance && <button className="primary tour-next" ref={next} onClick={() => go(step + 1)}>{current.next} <span aria-hidden="true">→</span></button>}
        {done && <a className="button" download="yaani-example.txt" href={"data:text/plain;charset=utf-8," + encodeURIComponent(demo.report)}>
          {t.download}
        </a>}
      </div>

      <footer>
        {done && <div className="tour-practice">
          <a href="/demo/reminder">{t.reminder}</a>
          <a href="/offers?sample=1">{t.negotiate}</a>
          <a href="/practice">{call.title}</a>
        </div>}
        <div className="tour-actions">
          <div>
            <a href="/film">{t.film}</a>
            <a href="/benchmarks">{t.evidence}</a>
          </div>
          <div>
            {step > 1 && <button className="link" onClick={() => go(step - 1)}><span aria-hidden="true">←</span> {t.back}</button>}
            <button className="link" onClick={restart}>{t.restart}</button>
          </div>
        </div>
        <details className="tour-clips" key={step} onToggle={event => {
          const panel = event.currentTarget;
          if (!panel.open) panel.querySelectorAll("video").forEach(video => video.pause());
        }}>
          <summary>{t.clips}</summary>
          {children}
        </details>
        <p>{call.made} {t.help}</p>
      </footer>
    </main>
  );
}

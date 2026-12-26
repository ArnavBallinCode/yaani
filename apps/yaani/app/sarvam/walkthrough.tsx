"use client";

import { useEffect, useRef, useState } from "react";
import { saveLang } from "@/lib/saved-lang";
import { SUMMARY_LANGS, type SummaryLang } from "@/lib/summary-view";
import { languages } from "../listen/copy";
import { proofText } from "./copy";
import { More } from "./more";
import { LiveCheck } from "./live";
import replies from "./replies.json";
import { dubbing } from "./uses";
import s from "./proof.module.css";

type Text = Record<SummaryLang, string>;
type Props = { initial: SummaryLang; loan: number; terms: [string, string]; equation: [string, string, string]; explanation: Text; question: Text };
const repo = "https://github.com/ArnavBallinCode/yaani/blob/main/";

function Recording({ src, label, error }: { src: string; label: string; error: string }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const audio = ref.current;
    return () => audio?.pause();
  }, []);
  return <>
    <audio ref={ref} src={src} controls preload="metadata" aria-label={label}
      onError={() => fail(true)} onPlaying={() => fail(false)} />
    {failed && <p role="alert" className={s.note}>{error}</p>}
  </>;
}

export function Walkthrough({ initial, loan, terms, equation, explanation, question }: Props) {
  const [lang, choose] = useState(initial);
  const [choice, pick] = useState(0);
  const t = proofText[lang];
  const clip = replies[lang][choice]!;
  const passed = clip.verdict === "correct";
  return (
    <div lang={lang} className={s.room} onPlayCapture={event => {
      for (const player of event.currentTarget.querySelectorAll("audio, video")) {
        if (player !== event.target && player instanceof HTMLMediaElement) player.pause();
      }
    }}>
      <header className={s.header}>
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <div className={s.picker} role="group" aria-label={t.language}>
          {SUMMARY_LANGS.map(l => <button key={l} type="button" lang={l} aria-pressed={lang === l}
            onClick={() => { choose(l); saveLang(l); }}>{languages[l]}</button>)}
        </div>
      </header>
      <main>
        <div className={s.intro}>
          <p className={s.label} lang="en">Yaani × Sarvam</p>
          <h1>{t.title}</h1>
          <p>{t.sub} <a href="#more">{dubbing.more[lang]} ↓</a></p>
        </div>
        <div className={s.pair}>
          <section className={s.paper}>
            <p className={s.note}><span lang="en">Udaan Sample Finance</span> · {t.fictional}</p>
            <h2>{t.terms}</h2>
            <p className={s.label}>Bulbul · {t.hear}</p>
            <p>{explanation[lang]}</p>
            <Recording key={lang} src={'/demo/hear/' + lang} label={t.hear} error={t.playError} />
            <p className={s.math}>{equation[0]} − {equation[1]} = <mark>{equation[2]}</mark></p>
            <blockquote lang="en">{terms[0]} {terms[1]}</blockquote>
          </section>
          <section className={s.check}>
            <p className={s.label}>{t.question}</p>
            <h2>{question[lang]}</h2>
            <div className={s.picker} role="group" aria-label={t.audio}>
              {t.choices.map((text, i) => <button type="button" key={i} aria-pressed={choice === i}
                onClick={() => pick(i)}>{text}</button>)}
            </div>
            <p className={s.note}>{t.script}</p>
            <p>“{clip.text}”</p>
            <Recording key={clip.id} src={'/replies/' + clip.id + '.wav'} label={t.audio} error={t.playError} />
            <div role="status" className={s.result} data-passed={passed}>
              <strong>{t.outcome} · {passed ? t.passed : t.held}</strong>
              <p>{t.reason[choice]}</p>
            </div>
            <LiveCheck lang={lang} id={clip.id} loan={loan} expected={passed} />
          </section>
        </div>
        <section className={s.steps}>
          <h2>{t.steps}</h2>
          <ol>
            {([
              ["Bulbul", t.voice, "sarvam"], ["Saaras", t.heard, "service"],
              ["Sarvam Prism", t.meaning, "engine"], ["Yaani", t.verify, null],
            ] as const).map(([name, text, file]) => <li key={name}>
              <a lang="en" href={repo + (file ? "apps/yaani/lib/" + file + ".ts" : "packages/core/src/grade/judge.ts")}>{name} ↗</a>
              <p>{text}</p>
            </li>)}
          </ol>
          <div className={s.actions}>
            <a className="button" href="/demo/loan">{t.try} →</a>
            <a href="/listen">{t.more} →</a>
            <a href={repo + "docs/LOAN-AUDIO.md#which-recordings-are-in-the-spoken-answer-walkthrough"}>{t.method} ↗</a>
          </div>
          <p className={s.note}>{t.help}</p>
        </section>
        <More lang={lang} />
      </main>
    </div>
  );
}

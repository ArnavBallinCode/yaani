"use client";

import { useEffect, useRef, useState } from "react";
import { SUMMARY_LANGS, type SummaryLang } from "@/lib/summary-view";
import { useReady } from "@/lib/use-ready";
import { languages, words } from "./copy";
import { recording, rounds } from "./library";
import styles from "./listen.module.css";

type Text = Record<SummaryLang, string>;
type Question = { text: Text; equation: string };
type Clip = ReturnType<typeof recording>;
type Copy = typeof words.en;

function Reply({ letter, clip, t, stopOther }: {
  letter: string; clip: Clip; t: Copy; stopOther: (audio: HTMLAudioElement) => void;
}) {
  const isReady = useReady();
  const ref = useRef<HTMLAudioElement>(null);
  const duration = clip.seconds.toFixed(1) + "s";
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const audio = ref.current;
    return () => audio?.pause();
  }, []);
  function toggle() {
    const audio = ref.current!;
    if (!audio.paused) return audio.pause();
    stopOther(audio);
    void audio.play().catch(error => {
      if (error.name !== "AbortError") setFailed(true);
    });
  }
  return (
    <figure className={styles.reply}>
      <audio preload="none" src={`/replies/${clip.id}.wav`} ref={ref}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onTimeUpdate={e => setElapsed(e.currentTarget.currentTime)} onError={() => setFailed(true)} />
      <div className={styles.track}>
        <strong>{letter}</strong>
        {failed ? <span className={styles.failure} role="status">{t.unavailable}</span> :
          <button type="button" disabled={!isReady} onClick={toggle} aria-label={(playing ? t.pause : t.play) + " " + letter + ", " + duration}>
            <span className={styles.play}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                <path d={playing ? "M5 4h5v16H5zm9 0h5v16h-5z" : "M6 3l15 9-15 9Z"} />
              </svg>
            </span>
            <svg className={styles.wave} viewBox="0 0 180 36" preserveAspectRatio="none" aria-hidden="true">
              {clip.bars.map((height, i) => (
                <rect key={i} x={i * 5} y={(36 - height) / 2} width="3" height={height} rx="1.5"
                  fill={elapsed > (i / clip.bars.length) * clip.seconds ? "var(--pen)" : "currentColor"} />
              ))}
            </svg>
            <span>{duration}</span>
          </button>}
      </div>
      <blockquote>“{clip.text}”</blockquote>
    </figure>
  );
}

function Outcome({ pair, t }: { pair: readonly Clip[]; t: Copy }) {
  return (
    <table className={styles.table}>
      <thead><tr><td /><th scope="col">{t.first}</th><th scope="col">{t.replay}</th></tr></thead>
      <tbody>{pair.map((clip, i) => (
        <tr key={clip.id}>
          <th scope="row">{i ? "B" : "A"}</th><td>{clip.first === "correct" ? t.passed : t.held}</td>
          <td data-pass={clip.passed}>{clip.passed ? t.passed : clip.right ? <strong>{t.miss}</strong> : t.held}</td>
        </tr>
      ))}</tbody>
    </table>
  );
}

export function Player({ initial, line, rule, two, three }: {
  initial: SummaryLang; line: string; rule: Text; two: Question; three: Question;
}) {
  const [lang, setLang] = useState(initial);
  const [index, setIndex] = useState(0);
  const [pick, setPick] = useState<number>();
  const current = useRef<HTMLAudioElement | null>(null);
  const question = useRef<HTMLHeadingElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const t = words[lang];
  const round = rounds[index]!;
  const [first, second] = round[lang];
  const pair = [recording(first), recording(second)] as const;
  const [a, b] = pair;
  const correct = a.right && b.right ? 2 : a.right ? 0 : b.right ? 1 : 3;
  const prompt = round.question === "two" ? two : three;
  const last = index === rounds.length - 1;

  function switchTo(next: HTMLAudioElement | null = null) {
    if (next !== current.current) current.current?.pause();
    current.current = next;
  }
  function nextPair() {
    switchTo();
    setPick(undefined);
    setIndex(last ? 0 : index + 1);
    requestAnimationFrame(() => {
      question.current?.focus({ preventScroll: true });
      question.current?.closest("section")?.scrollIntoView({ block: "nearest" });
    });
  }
  useEffect(() => {
    if (pick === undefined) return;
    answer.current?.focus({ preventScroll: true });
    answer.current?.scrollIntoView({ block: "nearest" });
  }, [pick]);

  return (
    <div className={styles.room} lang={lang}>
      <header className={styles.nav}>
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <a href="/benchmarks">{t.results} →</a>
      </header>
      <main>
        <div className={styles.heading}>
          <h1>{t.title}</h1>
          <div className={styles.langs} role="group" aria-label={t.languages}>
            {SUMMARY_LANGS.map(l => (
              <button key={l} type="button" lang={l} aria-pressed={l === lang} onClick={() => {
                if (l === lang) return;
                switchTo();
                setPick(undefined);
                setLang(l);
              }}>{languages[l]}</button>
            ))}
          </div>
        </div>
        <p className={styles.intro}>{t.intro}</p>
        <section className={styles.question}>
          <div className={styles.context}>
            <span>Udaan Sample Finance · {t.loan}</span>
            <b>{t.round} {index + 1} / {rounds.length}</b>
          </div>
          <blockquote lang="en"><mark>{line}</mark></blockquote>
          {lang !== "en" && <p>{rule[lang]}</p>}
          <h2 tabIndex={-1} ref={question}>{prompt.text[lang]}</h2>
        </section>
        <div className={styles.byline}>{t.synthetic} · Sarvam Bulbul</div>
        <div className={styles.pair}>
          {pair.map((clip, i) => <Reply key={clip.id} letter={i ? "B" : "A"} clip={clip} t={t} stopOther={switchTo} />)}
        </div>
        {pick === undefined ? (
          <fieldset className={styles.choices}>
            <legend>{t.choose}</legend>
            {t.options.map((label, i) => (
              <button key={label} type="button" onClick={() => { switchTo(); setPick(i); }}>{label}</button>
            ))}
          </fieldset>
        ) : (
          <div tabIndex={-1} ref={answer} className={styles.answer} role="region" aria-labelledby="outcome">
            <div>
              <h2 id="outcome">{pick === correct ? t.match : t.picked + " · " + t.options[pick]}{" "}
                <span>{t.expected} · {t.options[correct]}</span>
              </h2>
              <strong className={styles.equation}><mark>{prompt.equation}</mark></strong>
              <p>{t.explanations[index]}</p>
            </div>
            <Outcome pair={pair} t={t} />
            <div className={styles.next}>
              {last && <a className="button" href="/demo/loan">{t.real} →</a>}
              <button type="button" className={last ? styles.reset : "button"} onClick={nextPair}>
                {last ? t.restart : t.next + " →"}
              </button>
            </div>
          </div>
        )}
        <footer className={styles.foot}>
          <p>{t.source}</p>
          <a href="/film/voices">{t.film} · 0:42 →</a>
          <a href="https://github.com/ArnavBallinCode/yaani/blob/main/docs/LOAN-AUDIO.md">{t.evidence} →</a>
          {(!last || pick === undefined) && <a href="/demo/loan">{t.real} →</a>}
        </footer>
      </main>
    </div>
  );
}

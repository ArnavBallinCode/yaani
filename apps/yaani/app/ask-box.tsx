"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { helpText } from "@/lib/help-text";
import { CALL, PAGE, PICTURES, type HelpReply, type Topic } from "@/lib/help-topics";
import { summaryText } from "@/lib/summary-text";
import { moreText } from "@/lib/summary-text-more";
import { dirOf, hasVoice, htmlLang, isMore, LANG_NAMES, READ_LANGS, SCRIPTS, type ReadLang } from "@/lib/summary-view";
import { ICONS } from "./ask-icons";
import { Helper, type HelperMood } from "./helper";
import { Mic } from "./widget/ask";
import { usePlayer, useRecorder } from "./widget/use-voice";

/** Older people and children stop to think in the middle of a sentence, so it waits longer than a check does. */
const PAUSE_MS = 2_600;
const HELPER_PX = 134;
const MAX_QUESTION = 300;
const JSON_TYPE = { "content-type": "application/json" };

type Trouble = "unknown" | "unheard" | "noMic" | "down" | "too_many";
/** `question` is what someone said or typed, or null if they tapped a picture. */
type Found = { readonly topic: Topic; readonly question: string | null };

/** Transcripts of close languages can come back in the other one's letters, which would only confuse. */
const canRead = (words: string, lang: ReadLang) => SCRIPTS[lang].test(words) || SCRIPTS.en.test(words);

export function AskBox({ lang, onLang, onClose }: { lang: ReadLang; onLang: (lang: ReadLang) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const turn = useRef(0);
  const [isPicking, setPicking] = useState(false);
  const [isThinking, setThinking] = useState(false);
  const [trouble, setTrouble] = useState<Trouble | null>(null);
  const [found, setFound] = useState<Found | null>(null);
  const [typed, setTyped] = useState("");
  const [isVoiceDown, setVoiceDown] = useState(false);
  const here = usePathname();
  const player = usePlayer();
  const t = helpText[lang];
  const words = isMore(lang) ? moreText[lang] : summaryText[lang];

  useEffect(() => { dialog.current?.showModal(); }, []);
  // The title changes with what is on show, so everyone starts from the top each time, a screen reader included.
  useEffect(() => {
    title.current?.focus();
    dialog.current?.scrollTo(0, 0);
  }, [found, isPicking]);

  const { play, stop } = player;
  const say = useCallback(async (as: ReadLang, topic: Topic) => {
    if (!hasVoice(as)) return;
    const mine = ++turn.current;
    setVoiceDown(false);
    const response = await fetch("/api/v1/help/speech", { method: "POST", headers: JSON_TYPE, body: JSON.stringify({ lang: as, topic }) }).catch(() => null);
    const clip = response?.ok ? URL.createObjectURL(await response.blob()) : null;
    if (turn.current !== mine) return;
    if (!clip) return setVoiceDown(true);
    await play([clip]);
    URL.revokeObjectURL(clip);
  }, [play]);

  const ask = useCallback(async (body: BodyInit, isSpoken: boolean) => {
    const mine = ++turn.current;
    setTrouble(null);
    setThinking(true);
    const response = await fetch("/api/v1/help", { method: "POST", body, headers: isSpoken ? {} : JSON_TYPE }).catch(() => null);
    const reply = (await response?.json().catch(() => null)) as (HelpReply & { error?: undefined }) | { error: string } | null | undefined;
    if (turn.current !== mine) return;
    setThinking(false);
    if (!reply || reply.error !== undefined) return setTrouble(reply?.error === "not_heard" ? "unheard" : reply?.error === "too_many" ? "too_many" : "down");
    if (reply.lang !== lang) onLang(reply.lang);
    if (!reply.topic) return setTrouble("unknown");
    setFound({ topic: reply.topic, question: reply.question });
    if (isSpoken) void say(reply.lang, reply.topic);
  }, [lang, onLang, say]);

  const recorder = useRecorder(
    useCallback((audio: Blob) => {
      const form = new FormData();
      form.append("audio", audio);
      form.append("lang", lang);
      void ask(form, true);
    }, [ask, lang]),
    useCallback(() => setTrouble("noMic"), []),
    PAUSE_MS,
  );

  /** Whatever was being heard, looked up or said belongs to what was on show before. */
  function hush() {
    turn.current++;
    recorder.stop(false);
    stop();
    setThinking(false);
    setTrouble(null);
    setVoiceDown(false);
  }
  function show(next: Found | null) {
    hush();
    setFound(next);
  }
  function pick(next: ReadLang) {
    hush();
    setPicking(false);
    if (next !== lang) onLang(next);
  }
  function send(event: FormEvent) {
    event.preventDefault();
    if (typed.trim()) void ask(JSON.stringify({ question: typed, lang }), false);
  }
  function talk() {
    if (recorder.recording) return recorder.stop();
    setTrouble(null);
    // The answer is read aloud by itself, which a phone allows only if sound began with a tap.
    player.unlock();
    void recorder.start();
  }

  const mood: HelperMood = recorder.recording ? "listening" : isThinking ? "thinking" : player.speaking ? "talking" : "idle";
  const close = () => dialog.current?.close();

  function answer({ topic, question }: Found) {
    const page = PAGE[topic];
    return (
      <div className="ask-answer">
        {question && canRead(question, lang) && <p className="ask-heard">{t.asked} <q>{question}</q></p>}
        <p className="ask-words">{t.topics[topic][1]}</p>
        {hasVoice(lang) ? (
          <button type="button" className="plain listen" onClick={() => { if (player.speaking) return hush(); player.unlock(); void say(lang, topic); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{player.speaking ? <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /> : <path d="M8 5v14l11-7z" fill="currentColor" />}</svg>
            {player.speaking ? words.stop : words.listen}
          </button>
        ) : <p className="fine">{t.noVoice}</p>}
        {isVoiceDown && <p className="fine" role="status">{words.errors.voice}</p>}
        {CALL[topic]?.map((number) => <a key={number} className="button" href={`tel:${number}`}><Phone />{t.call.replace("{n}", number)}</a>)}
        {page && <a className="button" href={page} onClick={(event) => { if (page === here) { event.preventDefault(); close(); } }}>{t.show}</a>}
        {page && page !== "/read" && t.pages && <p className="fine">{t.pages}</p>}
        <button type="button" className="ask-again" onClick={() => show(null)}>{t.again}</button>
      </div>
    );
  }
  const home = (
    <>
      <button type="button" className="mic" ref={recorder.meter} disabled={isThinking} data-live={recorder.recording || undefined} onClick={talk}>
        <span className="disc"><Mic /></span>
        <span role="status">{isThinking ? t.thinking : recorder.recording ? t.listening : t.speak}</span>
      </button>
      {trouble ? <p className="note" role="alert">{trouble === "too_many" ? words.errors.too_many : t[trouble]}</p> : <p className="ask-sub">{t.speakSub}</p>}
      <h3>{t.tap}</h3>
      <ul className="ask-pictures">
        {PICTURES.map((topic) => <li key={topic}><button type="button" onClick={() => show({ topic, question: null })}>{ICONS[topic]}<span>{t.topics[topic][0]}</span></button></li>)}
      </ul>
      <form className="type" onSubmit={send}>
        <label htmlFor="ask-question">{t.type}</label>
        <input id="ask-question" value={typed} maxLength={MAX_QUESTION} autoComplete="off" enterKeyHint="send" onChange={(event) => setTyped(event.target.value)} />
        <button className="primary" disabled={isThinking || !typed.trim()}>{t.ask}</button>
      </form>
    </>
  );
  const languages = (
    <div className="ask-langs">
      {READ_LANGS.map((code) => <button key={code} type="button" lang={htmlLang(code)} dir={dirOf(code)} aria-pressed={code === lang} onClick={() => pick(code)}>{LANG_NAMES[code]}</button>)}
    </div>
  );

  return createPortal(
    <dialog className="ask-box" ref={dialog} aria-labelledby="ask-title" lang={htmlLang(lang)} dir={dirOf(lang)} onClose={onClose} onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
      <div className="ask-in">
        <div className="ask-bar">
          <button type="button" className="ask-lang" aria-expanded={isPicking} aria-label={`${words.language}: ${LANG_NAMES[lang]}`} onClick={() => { hush(); setPicking(!isPicking); }}>
            <b aria-hidden="true">अ A</b>{LANG_NAMES[lang]}
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d={isPicking ? "m5 12 5-5 5 5" : "m5 8 5 5 5-5"} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <button type="button" className="ask-close" onClick={close}>
            {words.close}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className="ask-head">
          <Helper mood={mood} side={HELPER_PX} />
          <h2 id="ask-title" ref={title} tabIndex={-1}>{isPicking ? words.language : found ? t.topics[found.topic][0] : t.title}</h2>
        </div>
        {isPicking ? languages : found ? answer(found) : home}
        <p className="fine">{t.note}</p>
      </div>
    </dialog>,
    document.body,
  );
}

const Phone = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 3h3l1.5 4.5-2 1.5a12 12 0 0 0 5.9 5.9l1.5-2 4.5 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.2 2 2 0 0 1 6.6 3z" fill="currentColor" /></svg>;

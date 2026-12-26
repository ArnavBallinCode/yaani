"use client";

import { useEffect, useRef, useState } from "react";
import { LANG_NAMES, SUMMARY_LANGS, type SummaryLang, type SummaryLine } from "@/lib/summary-view";
import { whatsappLink, whatsappText } from "@/lib/whatsapp";
import { AskTab } from "./ask-tab";
import { Menu } from "./menu";
import { usePlayer } from "./widget/use-voice";

const JSON_TYPE = { "content-type": "application/json" };

export function ToolHeader({ lang, label, disabled, onChoose }: { lang: SummaryLang; label: string; disabled: boolean; onChoose: (lang: SummaryLang) => void }) {
  return (
    <header className="site nav">
      <AskTab lang={lang} langs={SUMMARY_LANGS} onChoose={disabled ? undefined : onChoose} />
      <a className="wordmark" href="/" aria-label="Yaani"><mark>yaani</mark></a>
      <div className="tongues" role="group" aria-label={label}>
        {SUMMARY_LANGS.map((code) => <button key={code} lang={code} aria-pressed={code === lang} disabled={disabled} onClick={() => { if (code !== lang) onChoose(code); }}>{LANG_NAMES[code]}</button>)}
      </div>
      <Menu lang={lang} />
    </header>
  );
}

/** Reads signed lines aloud, one after another. `now` is the place in `lines` of the one being read. */
export function useReader(lines: readonly (SummaryLine | null)[], lang: SummaryLang) {
  const [voiceDown, setVoiceDown] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const clips = useRef(new Map<string, string>());
  const turn = useRef(0);
  const { play, stop, unlock } = usePlayer();
  useEffect(() => {
    const made = clips.current;
    return () => {
      turn.current++;
      made.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  function quiet() {
    turn.current++;
    stop();
    setNow(null);
  }
  async function listen() {
    unlock();
    const mine = ++turn.current;
    setVoiceDown(false);
    for (const [i, line] of lines.entries()) {
      if (!line) continue;
      setNow(i);
      let url = clips.current.get(line.signature);
      if (!url) {
        const response = await fetch("/api/v1/summary/speech", { method: "POST", headers: JSON_TYPE, body: JSON.stringify({ lang, ...line }) }).catch(() => null);
        if (response?.ok) clips.current.set(line.signature, (url = URL.createObjectURL(await response.blob())));
      }
      if (turn.current !== mine) return;
      if (!url) {
        setVoiceDown(true);
        break;
      }
      if (!(await play([url])) || turn.current !== mine) break;
    }
    if (turn.current === mine) setNow(null);
  }
  return { now, voiceDown, quiet, toggle: () => { if (now === null) void listen(); else quiet(); } };
}

export function ListenButton({ isOn, onClick, listen, stop }: { isOn: boolean; onClick: () => void; listen: string; stop: string }) {
  return (
    <button className="primary listen" onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">{isOn ? <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" /> : <path d="M8 5v14l11-7z" fill="currentColor" />}</svg>
      {isOn ? stop : listen}
    </button>
  );
}

/** One file at a time, as a button that says what it does and when it is reading. */
export function FilePick({ label, reading, isReading, disabled, onPick }: { label: string; reading: string; isReading: boolean; disabled: boolean; onPick: (file: File) => void }) {
  return (
    <label className="plain pick" data-off={disabled || undefined}>
      <input type="file" aria-label={label} accept="image/jpeg,image/png,application/pdf" disabled={disabled} onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) onPick(file);
      }} />
      <span role="status">{isReading ? reading : label}</span>
    </label>
  );
}

/** Nothing leaves this page until the person presses it. */
export function WhatsAppLink({ text, lang }: { text: string; lang: SummaryLang }) {
  const link = whatsappLink(text);
  return link && <a className="plain" href={link} target="_blank" rel="noopener noreferrer">{whatsappText[lang]}</a>;
}

export function Message({ title, sub, text, copy, copied, lang }: { title: string; sub: string; text: string; copy: string; copied: string; lang: SummaryLang }) {
  const [isCopied, setCopied] = useState(false);
  return (
    <section className="message">
      <h2>{title}</h2>
      <p>{sub}</p>
      <pre tabIndex={0}>{text}</pre>
      <div className="send">
        <button className="plain" onClick={() => { void navigator.clipboard.writeText(text).then(() => setCopied(true), () => {}); }}><span role="status">{isCopied ? copied : copy}</span></button>
        <WhatsAppLink text={text} lang={lang} />
      </div>
    </section>
  );
}

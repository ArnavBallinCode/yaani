"use client";
import { useState, useRef, useEffect } from "react";
import type { SummaryLang } from "@/lib/summary-view";
import styles from "./example.module.css";
import { useAsk, Answered } from "../widget/ask";
import { useRecorder } from "../widget/use-voice";
import { askText } from "@/lib/ask-text";
import { errorText } from "@/lib/ui-text";
import { loanText } from "@/lib/loan-text";

export function Conversation({ lang, text, suggestion }: { lang: SummaryLang; text: string; suggestion?: string | undefined }) {
  const t = askText[lang],
    tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const [q, set] = useState(""),
    [pending, wait] = useState(false),
    [loop, repeat] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const hasLine = useRef(false);
  const active = useRef(false),
    epoch = useRef(0);
  const a = useAsk({
    lang,
    errors: errorText[lang],
    path: "/api/v1/summary/ask",
    extra: () => ({ text }),
    sound: true,
    onAnswer: (answer) => {
      hasLine.current = !!answer.line;
    },
  });
  const mic = useRecorder(
    (audio) => void hear(audio),
    () => {
      stop();
      a.setNotice(errorText[lang].no_mic);
    },
  );
  function stop() {
    epoch.current++;
    active.current = false;
    repeat(false);
    mic.stop(false);
    a.stop();
    wait(false);
  }
  useEffect(() => {
    function hide() {
      if (document.hidden) stop();
    }
    function leave(event: Event) {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) stop();
    }
    document.addEventListener("focusin", leave);
    document.addEventListener("pointerdown", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      epoch.current++;
      active.current = false;
      document.removeEventListener("pointerdown", leave);
      document.removeEventListener("focusin", leave);
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  async function submit(question: string) {
    const turn = epoch.current;
    wait(true);
    hasLine.current = false;
    const end = await a.send(question);
    if (epoch.current !== turn) return;
    wait(false);
    if (end === "shown" && hasLine.current) a.setNotice(loanText[lang].voiceDown);
    if (end === "spoken" && active.current && !document.hidden) void mic.start();
    else {
      active.current = false;
      repeat(false);
    }
  }
  async function hear(audio: Blob) {
    const turn = epoch.current;
    wait(true);
    try {
      const body = new FormData();
      body.append("audio", audio);
      body.append("lang", lang);
      const r = await fetch("/api/v1/compare/told", { method: "POST", body });
      if (!r.ok) throw Error();
      const reply = await r.json();
      if (epoch.current !== turn) return;
      set(reply.text);
      await submit(reply.text);
    } catch {
      if (epoch.current === turn) {
        stop();
        a.setNotice(errorText[lang].voice_unavailable);
      }
    }
  }
  return (
    <section ref={panel} className="conversation">
      <h3>{t.open}</h3>
      <p>
        {tr(
          "Questions, audio and these terms go to Sarvam. Hands-free mode listens again after each spoken answer until stopped.",
          "सवाल, आवाज़ और शर्तें Sarvam को भेजी जाती हैं। हैंड्स-फ़्री में हर जवाब के बाद माइक फिर चालू होगा।",
          "प्रश्न, आवाज आणि अटी Sarvam कडे जातात. हँड्स-फ्रीमध्ये प्रत्येक उत्तरानंतर माइक पुन्हा सुरू होतो.",
        )}
      </p>
      {suggestion && !q && !pending && !mic.recording && !loop && (
        <button type="button" className={styles.suggestion} onClick={() => {
          set(suggestion);
          panel.current?.querySelector("input")?.focus();
        }}>
          {tr("Try", "पूछकर देखें", "विचारून पाहा")} “{suggestion}”
        </button>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!pending && !mic.recording && q.trim()) {
            a.unlock();
            void submit(q);
          }
        }}
      >
        <input
          value={q}
          disabled={pending || mic.recording}
          maxLength={300}
          placeholder={suggestion ? t.label : t.placeholder}
          aria-label={t.label}
          onChange={(e) => set(e.target.value)}
        />
        <div className="tools">
          <button className="primary" disabled={!q.trim() || pending || mic.recording}>
            {t.ask}
          </button>
          <button
            type="button"
            className="link"
            disabled={pending}
            onClick={() => {
              if (mic.recording) mic.stop();
              else {
                a.unlock();
                void mic.start();
              }
            }}
          >
            {mic.recording ? t.listening : t.speak}
          </button>
          {!loop && !pending && !mic.recording ? (
            <button
              type="button"
              className="link"
              onClick={() => {
                active.current = true;
                repeat(true);
                a.unlock();
                void mic.start();
              }}
            >
              {tr("Start hands-free", "हैंड्स-फ़्री शुरू करें", "हँड्स-फ्री सुरू करा")}
            </button>
          ) : (
            <button type="button" className="plain" onClick={stop}>
              {loanText[lang].stop}
            </button>
          )}
        </div>
      </form>
      <Answered t={t} busy={a.busy} asked={a.asked} notice={a.notice} onChoose={(choice) => {
        stop();
        set(choice);
        a.unlock();
        void submit(choice);
      }} />
      <p>{t.limits}</p>
    </section>
  );
}

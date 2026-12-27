"use client";

import { useEffect, useRef } from "react";
import { askText } from "@/lib/ask-text";
import { guideText } from "@/lib/compare-guide-text";
import { compareText } from "@/lib/compare-text";
import type { SummaryLang } from "@/lib/summary-view";
import { Helper } from "../helper";
import { Answered, AskForm, Mic } from "../widget/ask";
import type { GuideState } from "./use-guide";

const HELPER_PX = 104;

/** The character stays at the foot of the page while it explains. It can be stopped at any word, asked something, and then goes on. */
export function Guide({ lang, guide, isSilent }: { lang: SummaryLang; guide: GuideState; isSilent: boolean }) {
  const { mood, mic, ask, isBusy, isReading, isTyping, isWaiting, held } = guide;
  const t = askText[lang];
  const g = guideText[lang];
  const label = mic.recording ? t.listening : isBusy ? `${t.looking}…` : isReading ? t.interrupt : isWaiting ? g.checkSay : t.speak;
  const isFree = !isBusy && !mic.recording;
  const said = useRef<HTMLDivElement>(null);
  useEffect(() => { if (isTyping) said.current?.querySelector("input")?.focus(); }, [isTyping]);
  return (
    <aside className="explainer" aria-label={t.open}>
      {isSilent && <p className="note" role="status">{compareText[lang].voiceDown}</p>}
      {(isTyping || isBusy || ask.asked || ask.notice) && (
        <div className="explainer-said" ref={said}>
          <Answered lang={lang} busy={isBusy} asked={ask.asked} notice={ask.notice} />
          {isTyping && <AskForm lang={lang} busy={isBusy} onAsk={guide.send} />}
        </div>
      )}
      <div className="explainer-bar">
        <Helper mood={mood} side={HELPER_PX} />
        <div className="explainer-do">
          <button type="button" className="mic" ref={mic.meter} data-live={mic.recording || undefined} disabled={isBusy} onClick={() => guide.record(isWaiting ? "answer" : "question")}>
            <span className="disc"><Mic /></span>
            <span role="status">{label}</span>
          </button>
          {held !== null && isFree && <button type="button" className="primary carry-on" onClick={guide.carryOn}>{t.carry_on}</button>}
          <div className="links">
            {isWaiting && isFree && <button type="button" onClick={() => guide.record("question")}>{t.speak}</button>}
            {!isTyping && isFree && <button type="button" onClick={guide.type}>{g.type}</button>}
          </div>
        </div>
      </div>
    </aside>
  );
}

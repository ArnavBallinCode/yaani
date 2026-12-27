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
  const { mood, mic, ask, isBusy, isReading, isTyping, held } = guide;
  const t = askText[lang];
  const g = guideText[lang];
  const label = mic.recording ? t.listening : isBusy ? `${t.looking}…` : isReading ? t.interrupt : t.speak;
  const isFree = !isBusy && !mic.recording;
  const said = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  // The page keeps this much free at the bottom, however tall the answer in the bar is, so that the bar never covers what is being read.
  useEffect(() => {
    const root = document.documentElement;
    const watch = new ResizeObserver(([entry]) => root.style.setProperty("--guide", `${Math.ceil(entry!.borderBoxSize[0]!.blockSize)}px`));
    watch.observe(bar.current!);
    return () => { watch.disconnect(); root.style.removeProperty("--guide"); };
  }, []);
  useEffect(() => { if (isTyping) said.current?.querySelector("input")?.focus(); }, [isTyping]);
  return (
    <aside ref={bar} className="explainer" aria-label={t.open}>
      {isSilent && <p className="note" role="status">{compareText[lang].voiceDown}</p>}
      {(isTyping || isBusy || ask.asked || ask.notice) && (
        <div className="explainer-said" ref={said}>
          {isFree && <button type="button" className="shut" onClick={guide.shut}>{g.close}<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg></button>}
          <Answered lang={lang} busy={isBusy} asked={ask.asked} notice={ask.notice} onChoose={guide.send} />
          {isTyping && <AskForm lang={lang} busy={isBusy} onAsk={guide.send} />}
        </div>
      )}
      <div className="explainer-bar">
        <Helper mood={mood} side={HELPER_PX} />
        <div className="explainer-do">
          <button type="button" className="mic" ref={mic.meter} data-live={mic.recording || undefined} disabled={isBusy} onClick={() => guide.record("question")}>
            <span className="disc"><Mic /></span>
            <span role="status">{label}</span>
          </button>
          {held !== null && isFree && <button type="button" className="primary carry-on" onClick={guide.carryOn}>{t.carry_on}</button>}
          <div className="links">
            {!isTyping && isFree && <button type="button" onClick={guide.type}>{g.type}</button>}
          </div>
        </div>
      </div>
    </aside>
  );
}

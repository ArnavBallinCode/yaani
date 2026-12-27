"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { guideText } from "@/lib/compare-guide-text";
import type { Sums } from "@/lib/compare-view";
import type { SummaryLang } from "@/lib/summary-view";
import { Mic } from "../widget/ask";
import type { GuideState } from "./use-guide";

/** The person says the total back, by voice or by typing. */
export function TellBack({ lang, sums, guide: { answer, tell, record, mic, isBusy } }: { lang: SummaryLang; sums: Sums; guide: GuideState }) {
  const g = guideText[lang];
  const [draft, setDraft] = useState("");
  const said = useRef<HTMLDivElement>(null);
  // What was heard goes in the box, so that a wrong word can be put right.
  useEffect(() => { if (answer) setDraft(answer.words); }, [answer]);
  const isFree = !isBusy && !mic.recording;
  const reply = answer?.words === draft ? (answer.isRight ? sums.right : sums.again) : null;

  // Otherwise the reply could be under the character.
  useEffect(() => { if (reply) said.current?.scrollIntoView({ block: "nearest" }); }, [reply]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (draft.trim()) tell(draft);
  }
  return (
    <section className="tell-back" id="compare-check">
      <h2>{g.check}</h2>
      <p className="says">{sums.ask.text}</p>
      <form className="type" onSubmit={submit}>
        <label htmlFor="tell-back">{g.checkLabel}</label>
        <input id="tell-back" value={draft} maxLength={200} autoComplete="off" enterKeyHint="done" onChange={(event) => setDraft(event.target.value)} />
        <button className="primary" disabled={!draft.trim() || !isFree}>{g.checkGo}</button>
      </form>
      <button type="button" className="plain say" disabled={!isFree} onClick={() => record("answer")}><Mic />{g.checkSay}</button>
      <div ref={said} aria-live="polite">{reply && <p className={answer?.isRight ? "right" : "note"}><b>{reply.title}{lang === "hi" ? "।" : "."}</b> {reply.text}</p>}</div>
    </section>
  );
}

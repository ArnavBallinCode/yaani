"use client";

import { useEffect, useRef, useState } from "react";
import { createPen, findWords } from "@/embed/pen.js";
import { homeText } from "@/lib/home-text";
import { homeTextMore } from "@/lib/home-text-more";
import { answer, choicesFor, opening, roundAt, START, type Choice } from "@/lib/opening";
import { isMore, type ReadLang } from "@/lib/summary-view";

/** How tall the character is drawn, so a seat of any height fits it. */
const PEN_HEIGHT = 72;

/** The first thing to do on the homepage: try to agree, and find that only understanding the terms opens the button. */
export function OpeningCheck({ lang, onSolved, next, invite }: {
  lang: ReadLang;
  invite?: string;
  onSolved?: () => void;
  next?: { href: string; label: string };
}) {
  const t = (isMore(lang) ? homeTextMore[lang] : homeText[lang]).opening;
  const root = useRef<HTMLElement>(null);
  const told = useRef<HTMLParagraphElement>(null);
  const asked = useRef<HTMLHeadingElement>(null);
  const onward = useRef<HTMLAnchorElement>(null);
  const pen = useRef<ReturnType<typeof createPen> | null>(null);
  const [step, setStep] = useState(START);
  const [hasAgreed, setAgreed] = useState(false);
  const { borrowed, received, sum } = roundAt(step.round);
  const isOpen = step.phase === "open";

  useEffect(() => {
    const section = root.current!;
    const clause = section.querySelector(".clause")!;
    const drawn = createPen({
      find: (words: string) => findWords(clause, words),
      avoid: () => [clause.getBoundingClientRect()],
      seat: () => {
        const box = section.querySelector("[data-seat]")!.getBoundingClientRect();
        return { x: box.left + box.width * 0.13, y: box.top, size: box.height / PEN_HEIGHT };
      },
      bounds: () => ({ left: 0, top: 0, right: document.documentElement.clientWidth, bottom: innerHeight }),
      stays: true,
    });
    pen.current = drawn;
    // Off the screen it has nothing to do, so it stops drawing.
    const watch = new IntersectionObserver(([entry]) => drawn.hide(!entry!.isIntersecting));
    watch.observe(section);
    return () => {
      watch.disconnect();
      drawn.remove();
    };
  }, []);

  function choose(choice: Choice | "next") {
    const next = answer(step, choice);
    setStep(next);
    if (next.phase === step.phase) return;
    if (next.phase === "open") onSolved?.();
    if (next.phase === "ask") pen.current?.clear();
    else pen.current?.point({ words: opening.line, mark: "underline", note: roundAt(next.round).sum, lang: "en" });
    pen.current?.face(next.phase === "open" ? "happy" : "idle", 0);
  }

  // The buttons that were pressed are gone, so a keyboard or screen reader moves on to what replaced them.
  const phase = useRef(step.phase);
  useEffect(() => {
    if (phase.current === step.phase) return;
    phase.current = step.phase;
    (step.phase === "ask" ? asked : told).current?.focus({ preventScroll: true });
  }, [step.phase]);

  useEffect(() => {
    if (hasAgreed) onward.current?.focus();
  }, [hasAgreed]);

  const [prefix, fee, suffix] = opening.clause.split(/(Rs\. [\d,]*\d)/);
  const prompt = invite && step === START ? invite : t.locked;
  const hint = hasAgreed ? t.signed : isOpen ? t.open : step.isPressed ? t.pressed : prompt;

  return (
    <section className="opening" ref={root} aria-labelledby="guess-title">
      <p className="clause" lang="en" dir="ltr" aria-label={t.clause}>
        {fee ? <>{prefix}<mark>{fee}</mark>{suffix}</> : opening.clause}
      </p>
      <div className="opening-stage">
        <span data-seat aria-hidden="true" />
        <h2 id="guess-title" ref={asked} tabIndex={-1} className={step.phase === "ask" ? undefined : "sr"}>{step.round > 0 && `${t.same} `}{t.ask(borrowed)}</h2>
      </div>
      {step.phase === "ask" ? (
        <div className="opening-choices">
          {choicesFor(step.round, t.yes).map(({ choice, label }) => <button key={choice} type="button" onClick={() => choose(choice)}>{label}</button>)}
        </div>
      ) : (
        <div className="opening-answer">
          <p ref={told} tabIndex={-1}>{isOpen ? t.right : t.wrong(borrowed)} {t.cut(opening.fee)} <b lang={lang === "en" ? "hi" : undefined}>{t.that}</b>{t.reaches}</p>
          <strong>{received}</strong>
          <span className="sr">{sum}</span>
          {!isOpen && <button type="button" className="opening-again" onClick={() => choose("next")}>{t.again}</button>}
        </div>
      )}
      {hasAgreed && next ? (
        <a className="button opening-agree" data-open href={next.href} ref={onward} aria-describedby="agree-hint">
          {next.label} <span aria-hidden="true">{lang === "ur" ? "←" : "→"}</span>
        </a>
      ) : <button type="button" className="opening-agree" data-open={isOpen || undefined} aria-disabled={!isOpen || hasAgreed} aria-describedby="agree-hint" onClick={() => (isOpen ? setAgreed(true) : choose("yes"))}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path className="shackle" d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><rect x="5" y="11" width="14" height="10" rx="2.4" fill="currentColor" /></svg>
        {hasAgreed ? t.agreed : t.agree}
      </button>}
      <p className="opening-hint" id="agree-hint" role="status">{hint}</p>
    </section>
  );
}

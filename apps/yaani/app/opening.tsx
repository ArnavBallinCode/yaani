"use client";

import { useEffect, useRef, useState } from "react";
import { createPen, findWords } from "@/embed/pen.js";
import { answer, choicesFor, opening, roundAt, START, type Choice } from "@/lib/opening";

/** How tall the character is drawn, so a seat of any height fits it. */
const PEN_HEIGHT = 72;

/** The first thing to do on the homepage: try to agree, and find that only understanding the terms opens the button. */
export function OpeningCheck() {
  const root = useRef<HTMLElement>(null);
  const told = useRef<HTMLParagraphElement>(null);
  const asked = useRef<HTMLHeadingElement>(null);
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

  const hint = hasAgreed ? "This is a sample, so nothing was signed."
    : isOpen ? "It's open. You know what you're agreeing to."
    : step.isPressed ? "Everyone says yes. Tell me the amount, and it opens."
    : "Locked until you know what reaches your bank.";

  return (
    <section className="opening" ref={root} aria-labelledby="guess-title">
      <p className="clause" aria-label="Part of a sample loan agreement">{opening.clause}</p>
      <div className="opening-stage">
        <span data-seat aria-hidden="true" />
        <h2 id="guess-title" ref={asked} tabIndex={-1} className={step.phase === "ask" ? undefined : "sr"}>{step.round > 0 && "Same fee. "}You borrow {borrowed}. How much reaches your bank?</h2>
      </div>
      {step.phase === "ask" ? (
        <div className="opening-choices">
          {choicesFor(step.round).map(({ choice, label }) => <button key={choice} type="button" onClick={() => choose(choice)}>{label}</button>)}
        </div>
      ) : (
        <div className="opening-answer">
          <p ref={told} tabIndex={-1}>{isOpen ? "That's right." : `${borrowed} is what you borrow.`} The {opening.fee} fee is cut before the money is sent. <b lang="hi">यानी</b>, what reaches your bank is</p>
          <strong>{received}</strong>
          <span className="sr">{sum}</span>
          {!isOpen && <button type="button" className="opening-again" onClick={() => choose("next")}>Ask me with a different loan</button>}
        </div>
      )}
      <button type="button" className="opening-agree" data-open={isOpen || undefined} aria-disabled={!isOpen} aria-describedby="agree-hint" onClick={() => (isOpen ? setAgreed(true) : choose("yes"))}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path className="shackle" d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><rect x="5" y="11" width="14" height="10" rx="2.4" fill="currentColor" /></svg>
        {hasAgreed ? "Agreed" : "I agree"}
      </button>
      <p className="opening-hint" id="agree-hint" role="status">{hint}</p>
    </section>
  );
}

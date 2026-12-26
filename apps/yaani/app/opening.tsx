"use client";

import { useEffect, useRef, useState } from "react";
import { createPen, findWords } from "@/embed/pen.js";
import { opening, replyTo, type Guess } from "@/lib/opening";

/** How tall the character is drawn, so a seat of any height fits it. */
const PEN_HEIGHT = 72;

const CHOICES: readonly { guess: Guess; label: string }[] = [
  { guess: "borrowed", label: opening.borrowed },
  { guess: "received", label: opening.received },
  { guess: "unsure", label: "Not sure" },
];

/** The first thing to do on the homepage: guess, then watch the character mark the line that decides it. */
export function OpeningGuess() {
  const root = useRef<HTMLElement>(null);
  const answer = useRef<HTMLParagraphElement>(null);
  const pen = useRef<ReturnType<typeof createPen> | null>(null);
  const [guess, setGuess] = useState<Guess | null>(null);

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

  function choose(next: Guess) {
    setGuess(next);
    pen.current?.point({ words: opening.line, mark: "underline", note: opening.sum, lang: "en" });
    pen.current?.face(next === "received" ? "happy" : "idle", 0);
  }

  function again() {
    setGuess(null);
    pen.current?.clear();
    pen.current?.face("idle", 0);
  }

  // The buttons are gone once a guess is made, so a keyboard or screen reader moves on to the answer.
  useEffect(() => { if (guess) answer.current?.focus({ preventScroll: true }); }, [guess]);

  return (
    <section className="opening" ref={root} aria-labelledby="guess-title">
      <p className="clause" aria-label="Part of a sample loan agreement">{opening.clause}</p>
      <div className="opening-stage">
        <span data-seat aria-hidden="true" />
        <h2 id="guess-title" className={guess ? "sr" : undefined}>You borrow {opening.borrowed}. How much reaches your bank?</h2>
      </div>
      {guess ? (
        <div className="opening-answer">
          <p ref={answer} tabIndex={-1}>{replyTo(guess)} <b lang="hi">यानी</b>, what reaches your bank is</p>
          <strong>{opening.received}</strong>
          <button type="button" className="opening-again" onClick={again}>Guess again</button>
        </div>
      ) : (
        <div className="opening-choices">
          {CHOICES.map(({ guess: next, label }) => <button key={next} type="button" onClick={() => choose(next)}>{label}</button>)}
        </div>
      )}
    </section>
  );
}

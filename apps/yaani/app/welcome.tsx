"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { drawPen, STILL } from "@/embed/paper.js";
import { pickedLang, saveLang } from "@/lib/saved-lang";
import { LANG_NAMES, type SummaryLang } from "@/lib/summary-view";
import { welcomeText, type Place } from "@/lib/welcome-text";

/** Nobody has picked yet, so all three are shown, each in its own script. */
const ORDER: readonly SummaryLang[] = ["hi", "mr", "en"];
/** Where its hips are in the square it is drawn in, and how big it is. */
const STANDS = { x: 110, y: 122, size: 1.75, fold: 0, ground: 1, heading: 0, nib: undefined };

/** The character waves for the last part of every nine seconds it waits. Here it stays in that part, so it never stops waving. */
const HELLO = { every: 9000, from: 7560, lasts: 1400 };
const helloAt = (now: number) => Math.floor(now / HELLO.lasts) * HELLO.every + HELLO.from + (now % HELLO.lasts);

/** On a first visit, the helper asks for a language, then says hello in it. */
export function Welcome({ lang, isChosen, place }: { lang: SummaryLang; isChosen: boolean; place: Place }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const hello = useRef<HTMLHeadingElement>(null);
  const [isOpen, setOpen] = useState(false);
  const [picked, setPicked] = useState<SummaryLang | null>(null);

  useEffect(() => {
    if (isChosen) return;
    const before = pickedLang();
    if (before) {
      // Picked on one of the tools, before the site itself remembered it.
      saveLang(before);
      router.refresh();
    } else setOpen(true);
    // Only the first look matters. Picking a language must not close the hello.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (isOpen) dialog.current?.showModal(); }, [isOpen]);
  useEffect(() => { if (picked) hello.current?.focus(); }, [picked]);

  function pick(next: SummaryLang) {
    saveLang(next);
    setPicked(next);
    router.refresh();
  }
  function close() {
    // Closed without picking: the page stays as it is, and doesn't ask again.
    if (!picked) saveLang(lang);
    setOpen(false);
  }

  if (!isOpen) return null;
  const t = picked && welcomeText[picked];
  return (
    <dialog className="welcome" ref={dialog} aria-labelledby="welcome-title" lang={picked ?? undefined} onClose={close}>
      <Helper isTalking={picked !== null} />
      {t ? (
        <>
          <h2 id="welcome-title" ref={hello} tabIndex={-1}>{t.hello}</h2>
          <p>{t.about[place]}</p>
          <p className="fine">{t.change}</p>
          <button type="button" className="primary" onClick={() => dialog.current?.close()}>{t.start}</button>
        </>
      ) : (
        <>
          <h2 id="welcome-title">{ORDER.map((code) => <span key={code} lang={code}>{welcomeText[code].choose}</span>)}</h2>
          <div className="picks">{ORDER.map((code) => <button key={code} type="button" lang={code} onClick={() => pick(code)}>{LANG_NAMES[code]}</button>)}</div>
        </>
      )}
    </dialog>
  );
}

/** It waves until a language is picked, then talks with its hands. */
function Helper({ isTalking }: { isTalking: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const talking = useRef(isTalking);
  talking.current = isTalking;
  useEffect(() => {
    const draw = drawPen(canvas.current!);
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const tick = (now: number) => {
      const look = { motion: STILL, calm: calm.matches, isWaiting: !talking.current };
      if (talking.current) draw(STANDS, "talking", 0.35 + Math.sin(now / 130) * 0.3, now, look);
      else draw(STANDS, "idle", 0, helloAt(now), look);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <div className="helper" aria-hidden="true"><canvas ref={canvas} /></div>;
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { pickedLang, saveLang } from "@/lib/saved-lang";
import { dirOf, htmlLang, LANG_NAMES, MORE_LANGS, type ReadLang, type SummaryLang } from "@/lib/summary-view";
import { welcomeText, type Place } from "@/lib/welcome-text";
import { Helper } from "./helper";

/** Nobody has picked yet, so the question is asked in three languages, and each choice is in its own script. */
const ASKED: readonly SummaryLang[] = ["hi", "mr", "en"];

/** On a first visit, the helper asks for a language, then says hello in it. */
export function Welcome({ lang, isChosen, place }: { lang: ReadLang; isChosen: boolean; place: Place }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const hello = useRef<HTMLHeadingElement>(null);
  // The homepage offers languages alongside the example. The portal still asks before opening.
  const inline = place === "home";
  const [isOpen, setOpen] = useState(inline && !isChosen);
  const [more, showMore] = useState(false);
  const [picked, setPicked] = useState<ReadLang | null>(null);

  useEffect(() => {
    if (isChosen) return;
    const before = pickedLang();
    if (before) {
      // Picked on one of the tools, before the site itself remembered it.
      saveLang(before);
      setOpen(false);
      router.refresh();
    } else setOpen(true);
    // Only the first look matters. Picking a language must not close the hello.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (isOpen && !inline) dialog.current?.showModal(); }, [isOpen, inline]);
  useEffect(() => { if (picked) hello.current?.focus(); }, [picked]);

  function pick(next: ReadLang) {
    saveLang(next);
    setPicked(next);
    // Refreshing an already translated homepage can interrupt a tap on the loan link.
    if (!inline || next !== lang) router.refresh();
  }
  function close() {
    // Closed without picking: the page stays as it is, and doesn't ask again.
    if (!picked) saveLang(lang);
    setOpen(false);
    if (inline) document.querySelector<HTMLElement>("main h1")?.focus();
  }

  if (!isOpen || (inline && isChosen && !picked)) return null;
  const current = inline && isChosen ? lang : picked;
  const t = current && welcomeText[current];
  const choice = (code: ReadLang) => (
    <button key={code} type="button" lang={htmlLang(code)} onClick={() => pick(code)}>{LANG_NAMES[code]}</button>
  );
  return (
    <dialog className="welcome" ref={dialog} open={inline || undefined} aria-labelledby="welcome-title" lang={current ? htmlLang(current) : undefined} dir={current ? dirOf(current) : undefined}
      onKeyDown={event => { if (inline && event.key === "Escape") dialog.current?.close(); }} onClose={close}>
      {(!inline || picked) && <Helper mood={picked ? "talking" : "hello"} side={inline ? 78 : undefined} />}
      {t ? (
        <>
          <h2 id="welcome-title" ref={hello} tabIndex={-1}>{t.hello}</h2>
          <p>{t.about[place] ?? t.about.home}</p>
          <p className="fine">{t.change}</p>
          <button type="button" className="primary" onClick={() => dialog.current?.close()}>{t.start}</button>
        </>
      ) : (
        <>
          <h2 id="welcome-title">{ASKED.map((code) => <span key={code} lang={code}>{welcomeText[code].choose}</span>)}</h2>
          <div className="picks">
            {ASKED.map(choice)}
            {inline && <button type="button" aria-expanded={more} aria-controls="more-languages" onClick={() => showMore(!more)}>
              More <span>languages</span>
              <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true"><path d="M2 4.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>}
            {inline && <div id="more-languages" hidden={!more}>{MORE_LANGS.map(choice)}</div>}
          </div>
        </>
      )}
    </dialog>
  );
}

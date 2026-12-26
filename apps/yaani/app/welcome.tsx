"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { pickedLang, saveLang } from "@/lib/saved-lang";
import { dirOf, htmlLang, LANG_NAMES, type ReadLang, type SummaryLang } from "@/lib/summary-view";
import { welcomeText, type Place } from "@/lib/welcome-text";
import { Helper } from "./helper";

/** Nobody has picked yet, so the question is asked in three languages, and each choice is in its own script. */
const ASKED: readonly SummaryLang[] = ["hi", "mr", "en"];
const CHOICES: Readonly<Record<Place, readonly ReadLang[]>> = {
  home: ["hi", "en", "bn", "mr", "te", "ta", "gu", "ur", "kn", "od", "ml", "pa", "as", "mai"],
  portal: ASKED,
};

/** On a first visit, the helper asks for a language, then says hello in it. */
export function Welcome({ lang, isChosen, place }: { lang: ReadLang; isChosen: boolean; place: Place }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const hello = useRef<HTMLHeadingElement>(null);
  const [isOpen, setOpen] = useState(false);
  const [picked, setPicked] = useState<ReadLang | null>(null);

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

  function pick(next: ReadLang) {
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
    <dialog className="welcome" ref={dialog} aria-labelledby="welcome-title" lang={picked ? htmlLang(picked) : undefined} dir={picked ? dirOf(picked) : undefined} onClose={close}>
      <Helper mood={picked ? "talking" : "hello"} />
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
          <div className="picks" data-many={CHOICES[place].length > ASKED.length || undefined}>{CHOICES[place].map((code) => <button key={code} type="button" lang={htmlLang(code)} onClick={() => pick(code)}>{LANG_NAMES[code]}</button>)}</div>
        </>
      )}
    </dialog>
  );
}

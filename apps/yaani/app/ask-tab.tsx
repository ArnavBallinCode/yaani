"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HELP_TAB } from "@/lib/help-topics";
import { savedReadLang, saveLang } from "@/lib/saved-lang";
import { htmlLang, isMore, type ReadLang } from "@/lib/summary-view";
import { useReady } from "@/lib/use-ready";
import "./ask.css";

type Box = typeof import("./ask-box").AskBox;

/** The small tab at the top of every page. Whatever language someone asks in, the words change to it. */
export function AskTab<L extends ReadLang>({ lang, langs, onChoose }: { lang: L; /** What the page itself comes in. */ langs: readonly L[]; onChoose?: ((lang: L) => void) | undefined }) {
  const router = useRouter();
  const isReady = useReady();
  /** The box has every line in fourteen languages, so it is only fetched when someone wants it. */
  const [box, setBox] = useState<{ readonly Box: Box } | null>(null);
  const [isOpen, setOpen] = useState(false);
  /** Most pages come in three languages, so a person's own can be one that the page doesn't have. */
  const [own, setOwn] = useState<ReadLang>(lang);
  useEffect(() => {
    const saved = savedReadLang();
    setOwn(isMore(saved) ? saved : lang);
  }, [lang]);

  async function open() {
    // Without a connection there is nothing to show. The tab stays, to be pressed again.
    const loaded = box ?? (await import("./ask-box").then(({ AskBox }) => ({ Box: AskBox }), () => null));
    setBox(loaded);
    setOpen(loaded !== null);
  }
  function change(next: ReadLang) {
    setOwn(next);
    saveLang(next);
    const page = langs.find((code) => code === next);
    if (!page || page === lang) return;
    if (onChoose) onChoose(page);
    else router.refresh();
  }

  return (
    <>
      <button type="button" className="ask-tab" lang={htmlLang(own)} aria-haspopup="dialog" disabled={!isReady} onClick={() => void open()}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
        {HELP_TAB[own]}
      </button>
      {box && isOpen && <box.Box lang={own} onLang={change} onClose={() => setOpen(false)} />}
    </>
  );
}

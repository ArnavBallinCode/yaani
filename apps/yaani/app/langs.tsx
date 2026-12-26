"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { saveLang } from "@/lib/saved-lang";
import { htmlLang, LANG_NAMES, READ_LANGS, SUMMARY_LANGS, type ReadLang, type SummaryLang } from "@/lib/summary-view";
import { useReady } from "@/lib/use-ready";

/** The site's language buttons. The server then sends the same page in the new language. */
export function SiteLangs({ lang, label }: { lang: SummaryLang; label: string }) {
  const router = useRouter();
  const isReady = useReady();
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <div className="tongues site-langs" role="group" aria-label={label}>
      {SUMMARY_LANGS.map((code) => <button key={code} type="button" lang={code} aria-pressed={code === lang} disabled={!isReady} onClick={() => { saveLang(code); router.refresh(); }}>{LANG_NAMES[code]}</button>)}
    </div>
  );
}

/** The language button of a page that comes in every language. The phone or computer shows its own list, in big letters. */
export function LangPick({ lang, label, onChoose }: { lang: ReadLang; label: string; onChoose?: (lang: ReadLang) => void }) {
  const router = useRouter();
  const isReady = useReady();
  useEffect(() => { document.documentElement.lang = htmlLang(lang); }, [lang]);
  function choose(next: ReadLang) {
    saveLang(next);
    if (onChoose) onChoose(next);
    else router.refresh();
  }
  return (
    <div className="lang-pick">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
      <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 4.5l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      <select aria-label={label} lang={htmlLang(lang)} value={lang} disabled={!isReady} onChange={(event) => choose(event.target.value as ReadLang)}>
        {READ_LANGS.map((code) => <option key={code} value={code} lang={htmlLang(code)}>{LANG_NAMES[code]}</option>)}
      </select>
    </div>
  );
}

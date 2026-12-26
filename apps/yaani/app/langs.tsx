"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { saveLang } from "@/lib/saved-lang";
import { LANG_NAMES, SUMMARY_LANGS, type SummaryLang } from "@/lib/summary-view";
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

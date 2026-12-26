import { SUMMARY_LANGS, type SummaryLang } from "./summary-view";

const SAVED = "yaani-language";

/** Blocked storage must not stop the page. */
export function savedLang(): SummaryLang {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(SAVED);
  } catch { /* Private windows can refuse it. */ }
  const wanted = [saved, ...navigator.languages.map((tag) => tag.slice(0, 2))];
  return wanted.find((lang): lang is SummaryLang => SUMMARY_LANGS.includes(lang as SummaryLang)) ?? "en";
}

export function saveLang(lang: SummaryLang): void {
  try {
    localStorage.setItem(SAVED, lang);
  } catch { /* The choice then lasts only until the page closes. */ }
}

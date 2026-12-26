import { htmlLang, READ_LANGS, SUMMARY_LANGS, type ReadLang, type SummaryLang } from "./summary-view";

const SAVED = "yaani-language";
/** The same choice, where the server can read it. */
export const LANG_COOKIE = SAVED;
const YEAR = 365 * 24 * 60 * 60;

/** Blocked storage must not stop the page. */
function firstOf<L extends ReadLang>(langs: readonly L[]): L | undefined {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(SAVED);
  } catch { /* Private windows can refuse it. */ }
  const wanted = [saved, ...navigator.languages.map((tag) => tag.split("-")[0]!)];
  return wanted.flatMap((tag) => langs.find((lang) => lang === tag || htmlLang(lang) === tag) ?? [])[0];
}

export const savedLang = (): SummaryLang => firstOf(SUMMARY_LANGS) ?? "en";
/** For the page summary, which can also be read in the languages under "More". */
export const savedReadLang = (): ReadLang => firstOf(READ_LANGS) ?? "en";

/** What someone picked before in this browser, or null. Unlike `savedLang`, it doesn't guess. */
export function pickedLang(): SummaryLang | null {
  try {
    return SUMMARY_LANGS.find((lang) => lang === localStorage.getItem(SAVED)) ?? null;
  } catch {
    return null;
  }
}

export function saveLang(lang: ReadLang): void {
  try {
    localStorage.setItem(SAVED, lang);
  } catch { /* The choice then lasts only until the page closes. */ }
  // The site's own pages come in three languages, so a wider choice made for one summary doesn't change them.
  if ((SUMMARY_LANGS as readonly string[]).includes(lang)) document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=${YEAR}; samesite=lax`;
}

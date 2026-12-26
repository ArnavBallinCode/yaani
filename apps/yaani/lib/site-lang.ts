import { cookies } from "next/headers";
import { LANG_COOKIE } from "./saved-lang";
import { READ_LANGS, SUMMARY_LANGS, type ReadLang, type SummaryLang } from "./summary-view";

/**
 * `picked` is the person's own choice, out of every language. `lang` is for a page that only comes in three, and `isChosen`
 * says whether that is what they picked.
 */
export function langOf(saved: string | undefined): { lang: SummaryLang; isChosen: boolean; picked: ReadLang | null } {
  const lang = SUMMARY_LANGS.find((code) => code === saved);
  return { lang: lang ?? "en", isChosen: lang !== undefined, picked: READ_LANGS.find((code) => code === saved) ?? null };
}

/** The language someone picked, known before the page is sent, so it never shows in English first. */
export const siteLang = async () => langOf((await cookies()).get(LANG_COOKIE)?.value);

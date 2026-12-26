import { cookies } from "next/headers";
import { LANG_COOKIE } from "./saved-lang";
import { SUMMARY_LANGS, type SummaryLang } from "./summary-view";

export function langOf(saved: string | undefined): { lang: SummaryLang; isChosen: boolean } {
  const lang = SUMMARY_LANGS.find((code) => code === saved);
  return { lang: lang ?? "en", isChosen: lang !== undefined };
}

/** The language someone picked, known before the page is sent, so it never shows in English first. */
export const siteLang = async () => langOf((await cookies()).get(LANG_COOKIE)?.value);

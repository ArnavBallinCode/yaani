// What the server tells the summary panel. Safe for the browser.
export const SUMMARY_LANGS = ["en", "hi", "mr"] as const;
export type SummaryLang = (typeof SUMMARY_LANGS)[number];
/** Translated only when a person picks one. These are Sarvam's codes: Odia is "od" there and "or" everywhere else. */
export const MORE_LANGS = ["bn", "gu", "kn", "ml", "od", "pa", "ta", "te", "as", "mai", "ur"] as const;
export type MoreLang = (typeof MORE_LANGS)[number];
export type ReadLang = SummaryLang | MoreLang;
export const READ_LANGS: readonly ReadLang[] = [...SUMMARY_LANGS, ...MORE_LANGS];
export const isMore = (lang: ReadLang): lang is MoreLang => (MORE_LANGS as readonly string[]).includes(lang);
/** Sarvam can write these but has no voice for them, so they are only read. */
const SILENT_LANGS = ["as", "mai", "ur"] as const;
export type SpokenLang = Exclude<ReadLang, (typeof SILENT_LANGS)[number]>;
export const hasVoice = (lang: ReadLang): lang is SpokenLang => !(SILENT_LANGS as readonly string[]).includes(lang);
export const dirOf = (lang: ReadLang): "ltr" | "rtl" => (lang === "ur" ? "rtl" : "ltr");
/** The code a browser knows the language by. */
export const htmlLang = (lang: ReadLang): string => (lang === "od" ? "or" : lang);
export const LANG_NAMES: Readonly<Record<ReadLang, string>> = {
  en: "English", hi: "हिन्दी", mr: "मराठी",
  bn: "বাংলা", gu: "ગુજરાતી", kn: "ಕನ್ನಡ", ml: "മലയാളം", od: "ଓଡ଼ିଆ", pa: "ਪੰਜਾਬੀ", ta: "தமிழ்", te: "తెలుగు", as: "অসমীয়া", mai: "मैथिली", ur: "اردو",
};
/** Finds a language's own letters. */
export const SCRIPTS: Readonly<Record<ReadLang, RegExp>> = {
  en: /\p{Script=Latin}/u, hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u,
  bn: /\p{Script=Bengali}/u, gu: /\p{Script=Gujarati}/u, kn: /\p{Script=Kannada}/u, ml: /\p{Script=Malayalam}/u,
  od: /\p{Script=Oriya}/u, pa: /\p{Script=Gurmukhi}/u, ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u,
  // Assamese shares its script with Bengali but never uses Bengali's letter for r. Maithili can't be told from Hindi this way.
  as: /^(?!.*\u09b0).*\p{Script=Bengali}/su, mai: /\p{Script=Devanagari}/u, ur: /\p{Script=Arabic}/u,
};
export type SummaryKind = "page" | "selection";

export interface SummaryLine {
  readonly title: string;
  readonly text: string;
  /** Proves that this server wrote the line, so the voice cannot be made to say anything else. */
  readonly signature: string;
}

export interface SummaryPoint {
  /** The page's own words. */
  readonly quote: string;
  /** Null where a translation did not pass its checks. Missing where nobody has asked for that language yet. */
  readonly lines: Readonly<Record<SummaryLang, SummaryLine | null> & Partial<Record<MoreLang, SummaryLine | null>>>;
}

/** How many earlier questions go with a new one. */
export const MAX_EARLIER = 4;

/** A question asked before this one, and the lines it was answered with. The browser remembers these; the server does not. */
export interface Earlier {
  readonly question: string;
  readonly quotes: readonly string[];
}

/** What Yaani found for a person's own question. */
export interface Asked {
  readonly question: string;
  /** The document's own words, up to three sentences. */
  readonly quotes: readonly string[];
  readonly line: SummaryLine | null;
  /** What the voice says when there is no `line`. The screen shows the same words. */
  readonly say?: SummaryLine;
  /**
   * `answered`: `line` explains the quotes. `line_only`: the explanation failed its checks, or could not be made.
   * `question_open`: a check question is waiting, so only the line is shown. `wait`: the line would give away the guess. `not_found`: the terms do not say.
   */
  readonly outcome: "answered" | "line_only" | "question_open" | "wait" | "not_found" | "clarify";
  /** Short follow-up questions for an ambiguity, sent just like a typed question. */
  readonly choices?: readonly [string, string];
  /** The day that the person says the policy started: "2015-03-28", "2015-03" or "2015". */
  readonly start?: string;
}

export interface Summary {
  readonly kind: SummaryKind;
  /** True if the page was too long and only its first part was read. */
  readonly partial: boolean;
  readonly points: readonly SummaryPoint[];
}

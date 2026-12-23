// What the server tells the summary panel. Safe for the browser.
export const SUMMARY_LANGS = ["en", "hi", "mr"] as const;
export type SummaryLang = (typeof SUMMARY_LANGS)[number];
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
  /** Null where a translation did not pass its checks. */
  readonly lines: Readonly<Record<SummaryLang, SummaryLine | null>>;
}

export interface Summary {
  readonly kind: SummaryKind;
  /** True if the page was too long and only its first part was read. */
  readonly partial: boolean;
  readonly points: readonly SummaryPoint[];
}

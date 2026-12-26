// What the server tells the comparison page. Safe for the browser.
import type { SummaryLine } from "./summary-view";

export const MAX_TOLD = 3_000;

export interface Compared {
  /** The person's own words for what they were told. */
  readonly said: string;
  /** `different`: the paper says something else. `same`: it says so too. `missing`: no line of the paper settles it. */
  readonly verdict: "different" | "same" | "missing";
  /** The paper's own words. Empty when it says nothing about this. */
  readonly quotes: readonly string[];
  /** What those words mean. Null when that could not be said safely, and then the person reads the line itself. */
  readonly line: SummaryLine | null;
  /** True if a second model also read the paper and found nothing about this. */
  readonly twice?: boolean;
}

export interface Comparison {
  readonly points: readonly Compared[];
  /** True if the paper was too long and only its first part was read. */
  readonly partial: boolean;
}

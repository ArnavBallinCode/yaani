// What people might say to the made-up agent on /practice. Two Sarvam models wrote these on 29 December 2026, told to ask in unusual, everyday ways.
// What Prism made of each one is saved, so today's code reads them all again before each deploy, without calling Sarvam.
import { readFileSync } from "node:fs";
import { staysHere } from "../apps/yaani/lib/practice-agent";
import type { Hidden } from "../apps/yaani/lib/practice-asked";
import { readingOf, type Odds } from "../apps/yaani/lib/practice-read";
import { practiceFor } from "../apps/yaani/lib/practices";
import type { SituationId } from "../apps/yaani/lib/situations";

export interface PracticeLine {
  readonly offer: "sample" | SituationId;
  /** Hinglish is Hindi typed in English letters. */
  readonly lang: "en" | "hinglish" | "hi" | "mr";
  readonly text: string;
  /** The hidden costs that the line asks about, by our own reading, settled before Yaani read it. */
  readonly asks: readonly Hidden[];
  /** The line can be read in more than one way, so hearing one of `asks` is enough. */
  readonly any?: true;
  /** Hearing these too isn't a mistake. */
  readonly also?: readonly Hidden[];
  /** What Prism said. Options with odds under 0.05 are left out. */
  readonly prism: Odds;
  /** What the live site heard that day, with word lists alone. */
  readonly before: readonly Hidden[];
  /** What the new code heard the first time, with Prism. Never changed afterwards. */
  readonly outcome: readonly Hidden[];
}

export const practiceLines: readonly PracticeLine[] = readFileSync(new URL("./practice-lines.jsonl", import.meta.url), "utf8")
  .trim().split("\n").map((line) => JSON.parse(line) as PracticeLine);

/** The hidden costs that today's code hears in the line. Null stands for Sarvam being out of reach. */
export function heardToday({ offer, lang, text, prism }: PracticeLine, said: Odds | null = prism): readonly Hidden[] {
  const readings = said && !staysHere(text) ? new Map([[text, readingOf(said)]]) : undefined;
  return practiceFor(lang === "hinglish" ? "hi" : lang, { kind: offer }).asks.filter((ask) => ask.hear([text], readings).asked.length > 0).map(({ id }) => id);
}

export const isHeard = ({ asks, any }: PracticeLine, heard: readonly Hidden[]): boolean =>
  any ? asks.some((id) => heard.includes(id)) : asks.every((id) => heard.includes(id));
/** Something was counted that the line doesn't ask. On the page, that would hide a cost that nobody found. */
export const isTooMuch = ({ asks, also = [] }: PracticeLine, heard: readonly Hidden[]): boolean =>
  heard.some((id) => !asks.includes(id) && !also.includes(id));

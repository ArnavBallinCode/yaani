// Everything on the result page, in the order it is read aloud, so that the voice and the page never disagree. Safe for the browser.
import { askText } from "./ask-text";
import { guideText, numbered } from "./compare-guide-text";
import { compareText } from "./compare-text";
import type { Compared, Comparison, LoanTiming, Timing, Whole } from "./compare-view";
import type { Asked, SummaryLang, SummaryLine } from "./summary-view";

export interface Item {
  readonly key: string;
  readonly label?: string;
  /** What the person said or asked, in their own words, or else a short title. */
  readonly head: string;
  readonly isTheirs?: boolean;
  readonly choices?: readonly [string, string];
  readonly verdict?: Compared["verdict"];
  readonly text: string | null;
  readonly note?: string;
  readonly quotes: readonly string[];
  /** Null only where there is nothing safe to say. */
  readonly say: SummaryLine | null;
}
/** The place where the person is asked something back. It has a part of the page of its own. */
export const CHECK = "check";
/** The part about time, which has a picture and the dates below it. */
export const WHEN = "when";
/** What could come on top of the fixed money, with a box for the rate. */
export const BONUS = "bonus";

const textOf = ({ line, outcome }: Asked, lang: SummaryLang) => line?.text ?? askText[lang][outcome === "answered" ? "line_only" : outcome];

/** Somebody who asked when has just been told, so then only the picture and the dates are left to show. */
function whenItem({ line, quotes }: Timing | LoanTiming, answers: Comparison["answers"]): Item {
  const isTold = answers.some((asked) => asked.line?.text === line.text);
  return { key: WHEN, head: line.title, ...(isTold ? { text: null, quotes: [], say: null } : { text: line.text, quotes, say: line }) };
}

/** What they asked and what they were told, then the sum, then a question back to them. */
export function askedItems({ points, answers, sums }: Comparison, lang: SummaryLang): Item[] {
  const t = compareText[lang];
  const g = guideText[lang];
  const when = sums?.when ?? sums?.loan;
  return [
    ...answers.map((asked, i): Item => ({
      ...(asked.choices && { choices: asked.choices }),
      key: `answer${i}`, label: numbered(g.question, i), head: asked.question, isTheirs: true, quotes: asked.quotes, say: asked.say, text: textOf(asked, lang),
    })),
    ...(sums ? [{ key: "sums", head: sums.line.title, text: sums.line.text, note: g.sumsNote, quotes: sums.quotes, say: sums.line }] : []),
    ...(sums?.growth ? [{ key: "growth", head: sums.growth.line.title, text: sums.growth.line.text, quotes: sums.growth.quotes, say: sums.growth.line }] : []),
    ...(sums?.bonus ? [{ key: BONUS, head: sums.bonus.line.title, text: sums.bonus.line.text, quotes: sums.bonus.quotes, say: sums.bonus.line }] : []),
    ...(when ? [whenItem(when, answers)] : []),
    ...points.map(({ said, verdict, quotes, line, twice, say }, i): Item => ({
      key: `point${i}`, label: numbered(g.promise, i), head: said, isTheirs: true, verdict, quotes, say,
      text: line?.text ?? (verdict === "missing" ? null : t.lineOnly),
      ...(verdict === "missing" ? { note: quotes.length ? t.unclear : twice ? t.absentTwice : t.absent } : {}),
    })),
    ...(sums ? [{ key: CHECK, head: sums.ask.title, text: sums.ask.text, quotes: [], say: sums.ask }] : []),
  ];
}

/** What anybody should know, then the other lines that could cost money. A line that the page already explains is not explained again. */
export function wholeItems({ basics, points }: Whole, asked: readonly Item[], lang: SummaryLang): Item[] {
  const shown = [...asked, ...basics].flatMap(({ quotes }) => quotes);
  const isShown = (quote: string) => shown.some((other) => other.includes(quote) || quote.includes(other));
  return [
    ...basics.map((basic, i): Item => ({ key: `basic${i}`, head: basic.question, quotes: basic.quotes, say: basic.say, text: textOf(basic, lang) })),
    ...points.filter(({ quote }) => !isShown(quote)).map(({ quote, lines }, i): Item => ({
      key: `whole${i}`, label: numbered(guideText[lang].point, i), head: lines[lang]?.title ?? "", quotes: [quote], say: lines[lang],
      text: lines[lang]?.text ?? compareText[lang].lineOnly,
    })),
  ];
}

/** The explanation as a message, to keep or to send to somebody at home. */
export const asMessage = (items: readonly Item[], lang: SummaryLang): string =>
  items.filter(({ key }) => key !== CHECK).map(({ label, head, isTheirs, verdict, text, note, quotes }) => [
    [label, isTheirs ? `“${head}”` : head].filter(Boolean).join(": "),
    [verdict && `${compareText[lang].verdict[verdict]}${lang === "hi" ? "।" : "."}`, text, note].filter(Boolean).join(" "),
    quotes.length ? `${guideText[lang].paper}: “${quotes.join(" ")}”` : "",
  ].filter(Boolean).join("\n")).join("\n\n");

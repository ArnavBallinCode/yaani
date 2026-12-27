// Explains a whole paper to somebody who may not know what to ask: what anybody should know before they agree, each with its own line.
// Where the paper says nothing about it, that is the answer, because it is what to ask the company.
import { answerFrom } from "./ask";
import { fromLeaving } from "./ask-schedule";
import { askText } from "./ask-text";
import { guideText } from "./compare-guide-text";
import type { Answer, Whole } from "./compare-view";
import { loanPlan } from "./loan-plan";
import { forThisCustomer } from "./policy-promise";
import { coverOnDeath, policySums, sayCover, SUM_TITLES } from "./policy-sums";
import { SarvamError } from "./sarvam";
import { ServiceError, type Deps } from "./service";
import { chunks, isText, line, summarise } from "./summary";
import { withinSummaries } from "./summary-budget";
import { SUMMARY_LANGS, type Asked, type SummaryLang, type SummaryPoint } from "./summary-view";

const MAX_PAPER_TEXT = 75_000;
const BASICS = {
  what: "What kind of product or agreement is this? Say only the kind, without amounts or years.",
  pay: "How much do I have to pay, and how often?",
  late: "What happens if I pay late or stop paying?",
  leave: "What do I get back or lose if I leave early or cancel?",
  family: "What does the family get if the insured person dies?",
} as const;
export type Basic = keyof typeof BASICS;
const IS_INSURANCE = /\b(?:sum assured|life assured|life insured|death benefit|nominee)\b/i;

/** The sum already says what they pay, and only insurance has something for the family. */
const basicsFor = (paper: string): Basic[] => [
  "what", ...(policySums(paper) || loanPlan(paper) ? [] : ["pay" as const]), "late", "leave", ...(IS_INSURANCE.test(paper) ? ["family" as const] : []),
];

/** The schedule has the family's amount as a row of its own, so code says it and no model is asked. */
function fromCover(paper: string, lang: SummaryLang): Asked | null {
  const cover = coverOnDeath(paper);
  return cover && { question: guideText[lang].basics.family, quotes: [cover.quote], line: line(lang, SUM_TITLES[lang].cover, sayCover(cover, lang)), outcome: "answered" };
}

/** What code can read for itself. */
function fromRows(basic: Basic, paper: string, lang: SummaryLang): Asked | null {
  if (basic === "family") return fromCover(paper, lang);
  return basic === "leave" ? fromLeaving(paper, guideText[lang].basics.leave, lang) : null;
}

/** Where an answer could not be put in simple words, the summary may have done it for the same line, and its words have passed the same checks. */
function explained(found: Asked, points: readonly SummaryPoint[], lang: SummaryLang): Asked {
  const [own] = found.quotes;
  const twin = found.line || !own ? undefined : points.find(({ quote, lines }) => lines[lang] && (own.includes(quote) || quote.includes(own)));
  return twin ? { ...found, quotes: [twin.quote], line: twin.lines[lang], outcome: "answered" } : found;
}

export async function explainWhole(deps: Deps, input: Record<string, unknown>): Promise<Whole> {
  const { paper: given, lang: as } = input;
  if (!isText(given, 2_000_000) || !SUMMARY_LANGS.includes(as as SummaryLang)) throw new ServiceError("bad_request", 400);
  const lang = as as SummaryLang;
  const paper = forThisCustomer(given.trim().slice(0, MAX_PAPER_TEXT));
  const asked = basicsFor(paper);
  const answers = withinSummaries(deps, asked.length * (2 * chunks(paper).length + 9), (sarvam) =>
    Promise.all(asked.map((basic) => fromRows(basic, paper, lang) ?? answerFrom(sarvam, paper, BASICS[basic], guideText[lang].basics[basic], lang, deps.now()))));
  try {
    const [found, { points }] = await Promise.all([answers, summarise(deps, { text: paper, kind: "page" })]);
    const basics = found.map((next): Answer => {
      const known = explained(next, points, lang);
      return { ...known, say: line(lang, known.question, known.line?.text ?? askText[lang][known.outcome === "answered" ? "line_only" : known.outcome]) };
    });
    return { basics, points };
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    console.error(error.message);
    throw new ServiceError("summary_unavailable", 503);
  }
}

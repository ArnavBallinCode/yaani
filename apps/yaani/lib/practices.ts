// Every way to practise by typing, in one shape, so the page doesn't care which one it shows.
import { ownGreeting, ownReplies, money, type Offer } from "./own-offer";
import { ownOfferText } from "./own-offer-text";
import { ASKS, heard, lenderReply, SAMPLE_LINES } from "./practice-call";
import { practiceCallText } from "./practice-call-text";
import { situationText } from "./situation-text";
import { lineOf, situationAsksIn, situations, type SituationId } from "./situations";
import type { SummaryLang } from "./summary-view";

/** What somebody picked. "sample" is also what the voice agent plays. */
export type Choice = { readonly kind: "sample" | SituationId } | { readonly kind: "own"; readonly offer: Offer };

export interface PracticeAsk {
  readonly id: string;
  readonly name: string;
  readonly example: string;
  readonly answer: string;
  /** The first line in which the person asked it, in their own words. */
  readonly find: (lines: readonly string[]) => string | null;
  /** The lines of the terms that settle it, with our sum when the paper doesn't print the figure. Null when the paper doesn't say. */
  readonly paper: { readonly from: string; readonly lines: readonly string[]; readonly amount?: string } | null;
}
export interface Practice {
  readonly greeting: string;
  readonly reply: (line: string, turn: number) => string;
  readonly asks: readonly PracticeAsk[];
  readonly count: string;
  readonly made: readonly string[];
  readonly rule: { readonly text: string; readonly href: string } | null;
}

const RULES: Partial<Readonly<Record<SituationId, string>>> = {
  loan_app: "https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12848",
  gold: "https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12859",
};
const unquoted = (text: string) => text.replace(/[“”]/g, "");

function sample(lang: SummaryLang): Practice {
  const t = practiceCallText[lang];
  return {
    greeting: t.greeting, reply: (line, turn) => lenderReply(lang, line, turn), count: t.count, made: [t.made], rule: null,
    asks: ASKS.map((id) => ({
      id, name: t.name[id], example: unquoted(t.try[id]), answer: t.answers[id], find: (lines) => heard(lines)[id], paper: { from: t.paper, lines: [SAMPLE_LINES[id]] },
    })),
  };
}

function own(lang: SummaryLang, offer: Offer): Practice {
  const t = ownOfferText[lang];
  const answers = ownReplies(lang, offer);
  return {
    ...sample(lang), greeting: ownGreeting(lang, offer), reply: (line, turn) => lenderReply(lang, line, turn, answers), count: t.count, made: [t.made],
    asks: sample(lang).asks.map((ask, i) => {
      const fact = offer.facts[ASKS[i]!];
      return { ...ask, answer: answers[ASKS[i]!], paper: fact && { from: t.from, lines: fact.lines, amount: `${fact.sum ? `${fact.sum} = ` : ""}${money(fact.amount)}` } };
    }),
  };
}

function situation(lang: SummaryLang, id: SituationId): Practice {
  const t = situationText[lang];
  const call = practiceCallText[lang];
  const { asks, company, terms } = situations[id];
  const line = (name: Parameters<typeof lineOf>[2]) => lineOf(id, lang, name);
  const pushes = [line("push1"), line("push2"), line("push3")];
  const answers = [line("answer1"), line("answer2"), line("answer3")];
  const text = t.rule[id];
  const href = RULES[id];
  return {
    greeting: line("greeting"), count: call.count, made: [t.made.replace("{company}", company), t.drafted], rule: text && href ? { text, href } : null,
    reply: (said, turn) => {
      const asked = situationAsksIn(id, said);
      return asked.length > 0 ? asked.map((ask) => answers[asks.indexOf(ask)]).join(" ") : pushes[turn % pushes.length]!;
    },
    asks: asks.map((ask, i) => {
      const [name, example] = ask === "fee" || ask === "received" || ask === "total" ? [call.name[ask], t.example[ask]] : t.ask[ask];
      return { id: ask, name, example, answer: answers[i]!, find: (lines) => lines.find((said) => situationAsksIn(id, said).includes(ask)) ?? null, paper: { from: call.paper, lines: [terms[ask]!] } };
    }),
  };
}

export function practiceFor(lang: SummaryLang, choice: Choice): Practice {
  if (choice.kind === "own") return own(lang, choice.offer);
  return choice.kind === "sample" ? sample(lang) : situation(lang, choice.kind);
}

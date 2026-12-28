// Every way to practise by typing, in one shape, so the page doesn't care which one it shows.
import { ownGreeting, ownReplies, money, type Offer } from "./own-offer";
import { ownOfferText } from "./own-offer-text";
import { agentReply, smallFacts, type Small } from "./practice-agent";
import { agentText } from "./practice-agent-text";
import { hear, MONTHLY, RULES, type Heard, type Hidden, type Reading, type Readings, type Rule } from "./practice-asked";
import { ASKS, SAMPLE_LINES, SAMPLE_SMALL } from "./practice-call";
import { practiceCallText } from "./practice-call-text";
import { situationText } from "./situation-text";
import { lineOf, situations, type SituationId } from "./situations";
import type { SummaryLang } from "./summary-view";

/** What somebody picked. "sample" is also what the voice agent plays. */
export type Choice = { readonly kind: "sample" | SituationId } | { readonly kind: "own"; readonly offer: Offer };

/** One thing to find out. */
interface Find {
  readonly id: Hidden;
  readonly name: string;
  readonly example: string;
  /** What the agent says when it's asked outright. Null when somebody's own paper doesn't show it. */
  readonly answer: string | null;
  /** The lines of the terms that settle it, with our sum when the paper doesn't print the figure. Null when the paper doesn't say. */
  readonly paper: { readonly from: string; readonly lines: readonly string[]; readonly amount?: string } | null;
}
interface Frame {
  readonly greeting: string;
  readonly count: string;
  readonly made: readonly string[];
  readonly rule: { readonly text: string; readonly href: string } | null;
}
export interface Practice extends Frame {
  /** What the agent says to a line, after everything it has said so far. */
  readonly reply: (line: string, said: readonly string[], reading?: Reading) => string;
  /** The last thing it says. After this there's nobody to answer. */
  readonly bye: string;
  /** Each comes with the person's own lines that asked it, or that came near. */
  readonly asks: readonly (Find & { readonly hear: (lines: readonly string[], readings?: Readings) => Heard })[];
}
interface Plan extends Frame {
  readonly finds: readonly Find[];
  readonly pushes: readonly string[];
  readonly small: Small;
  /** Only where the usual rule for a question doesn't fit. */
  readonly rules?: Partial<Readonly<Record<Hidden, Rule>>> | undefined;
}

const SOURCES: Partial<Readonly<Record<SituationId, string>>> = {
  loan_app: "https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12848",
  gold: "https://www.rbi.org.in/scripts/NotificationUser.aspx?Id=12859",
};
const unquoted = (text: string) => text.replace(/[“”]/g, "");

function sample(lang: SummaryLang): Plan {
  const t = practiceCallText[lang];
  return {
    greeting: t.greeting, count: t.count, made: [t.made], rule: null, pushes: t.pushes, small: SAMPLE_SMALL, rules: { total: MONTHLY },
    finds: ASKS.map((id) => ({ id, name: t.name[id], example: unquoted(t.try[id]), answer: t.answers[id], paper: { from: t.paper, lines: [SAMPLE_LINES[id]] } })),
  };
}

function own(lang: SummaryLang, offer: Offer): Plan {
  const t = ownOfferText[lang];
  const plan = sample(lang);
  const answers = ownReplies(lang, offer);
  return {
    ...plan, greeting: ownGreeting(lang, offer), count: t.count, made: [t.made], small: { ...offer, size: offer.borrowed },
    finds: ASKS.map((id, i) => {
      const fact = offer.facts[id];
      return { ...plan.finds[i]!, answer: answers[id], paper: fact && { from: t.from, lines: fact.lines, amount: `${fact.sum ? `${fact.sum} = ` : ""}${money(fact.amount)}` } };
    }),
  };
}

function situation(lang: SummaryLang, id: SituationId): Plan {
  const t = situationText[lang];
  const call = practiceCallText[lang];
  const { asks, company, rules, small, terms } = situations[id];
  const line = (name: Parameters<typeof lineOf>[2]) => lineOf(id, lang, name);
  const answers = [line("answer1"), line("answer2"), line("answer3")];
  const text = t.rule[id];
  const href = SOURCES[id];
  return {
    greeting: line("greeting"), count: call.count, made: [t.made.replace("{company}", company), t.drafted], rule: text && href ? { text, href } : null,
    pushes: [line("push1"), line("push2"), line("push3")], small, rules,
    finds: asks.map((ask, i) => {
      const [name, example] = ask === "fee" || ask === "received" || ask === "total" ? [call.name[ask], t.example[ask]] : t.ask[ask];
      return { id: ask, name, example, answer: answers[i]!, paper: { from: call.paper, lines: [terms[ask]!] } };
    }),
  };
}

function planFor(lang: SummaryLang, choice: Choice): Plan {
  if (choice.kind === "own") return own(lang, choice.offer);
  return choice.kind === "sample" ? sample(lang) : situation(lang, choice.kind);
}

export function practiceFor(lang: SummaryLang, choice: Choice): Practice {
  const { finds, pushes, small, rules, ...frame } = planFor(lang, choice);
  const ruleOf = (id: Hidden) => rules?.[id] ?? RULES[id];
  const agent = {
    lang, pushes, facts: smallFacts(lang, small),
    answers: finds.flatMap(({ id, answer }) => answer === null ? [] : [{ id, rule: ruleOf(id), text: answer }]),
  };
  return {
    ...frame, bye: agentText[lang].bye,
    reply: (line, said, reading) => agentReply(agent, line, said, reading),
    asks: finds.map((find) => ({ ...find, hear: (lines, readings) => hear({ id: find.id, rule: ruleOf(find.id) }, lines, readings) })),
  };
}

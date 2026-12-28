// Practising with somebody's own loan terms. Everything here runs in the browser, and code takes every figure from a line of the paper.
import { extractLoan } from "./loan-extract";
import { ownOfferText } from "./own-offer-text";
import type { Ask } from "./practice-call";
import type { SummaryLang } from "./summary-view";

export interface Fact {
  readonly amount: number;
  readonly months?: number;
  /** How code worked the amount out, when the paper doesn't print it. */
  readonly sum?: string;
  /** The lines of the paper it came from, as printed. */
  readonly lines: readonly string[];
}
export interface Offer {
  readonly borrowed: number | null;
  readonly instalment: number | null;
  readonly months: number | null;
  /** Null where the paper doesn't show it clearly. That is worth finding out too. */
  readonly facts: Readonly<Record<Ask, Fact | null>>;
}

const inPaise = (rupees: number) => Math.round(rupees * 100);
const unique = (lines: readonly string[]) => [...new Set(lines)];
/** Rupees as people in India write them, with paise only when there are some. */
export const money = (rupees: number) => `₹${rupees.toLocaleString("en-IN", { minimumFractionDigits: Number.isInteger(rupees) ? 0 : 2 })}`;

/** Null when the text shows none of the three costs, because then there is nothing to find. */
export function readOffer(text: string): Offer | null {
  const { borrowed, received, months, instalment } = extractLoan(text);
  const isLess = borrowed && received && received.value < borrowed.value;
  const facts = {
    fee: isLess ? { amount: (inPaise(borrowed.value) - inPaise(received.value)) / 100, sum: `${money(borrowed.value)} − ${money(received.value)}`, lines: unique([borrowed.line, received.line]) } : null,
    // More money than the loan can't be right, so the paper needs another look.
    received: received && !(borrowed && received.value > borrowed.value) ? { amount: received.value, lines: [received.line] } : null,
    total: months && instalment ? { amount: (inPaise(instalment.value) * months.value) / 100, months: months.value, sum: `${months.value} × ${money(instalment.value)}`, lines: unique([instalment.line, months.line]) } : null,
  };
  return Object.values(facts).some(Boolean) ? { borrowed: borrowed?.value ?? null, instalment: instalment?.value ?? null, months: months?.value ?? null, facts } : null;
}

export function ownGreeting(lang: SummaryLang, { borrowed }: Offer): string {
  const t = ownOfferText[lang];
  return borrowed === null ? t.greeting : t.greetingFor.replace("{amount}", money(borrowed));
}

/** What the agent says when it is asked about each cost. Null when the paper doesn't show it, so there is nothing true to say. */
export function ownReplies(lang: SummaryLang, { facts }: Offer): Readonly<Record<Ask, string | null>> {
  const t = ownOfferText[lang];
  const reply = (ask: Ask) => {
    const fact = facts[ask];
    return fact ? t.answers[ask].replace("{amount}", money(fact.amount)).replace("{months}", String(fact.months)) : null;
  };
  return { fee: reply("fee"), received: reply("received"), total: reply("total") };
}

// The check on the homepage's first screen. Every figure comes from the sample agreement, and has to add up.
import { publicDocs } from "@yaani/core";

interface Round {
  readonly borrowed: string;
  readonly received: string;
  readonly sum: string;
}

export interface Opening {
  readonly fee: string;
  /** The part of the agreement shown on the page. */
  readonly clause: string;
  /** The sentence in it that the character marks. */
  readonly line: string;
  /** The agreement's own loan first, then the same fee on other loans, so that repeating an answer doesn't work. */
  readonly rounds: readonly Round[];
}

export type Choice = "borrowed" | "received" | "yes";

export interface Step {
  readonly round: number;
  readonly phase: "ask" | "explain" | "open";
  /** Someone tried to agree without answering. */
  readonly isPressed: boolean;
}

export const START: Step = { round: 0, phase: "ask", isPressed: false };
const OTHER_LOANS = [50_000, 120_000, 60_000];

const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

export function readOpening(terms: string): Opening {
  const text = terms.replace(/^\d+\. /gm, "").replaceAll("\n", " ");
  const line = /A processing fee of Rs\. ([\d,]+),[^.]*?before payment\./.exec(text);
  const amount = (found: string | undefined) => Number(found?.replaceAll(",", ""));
  const borrowed = amount(/sanctioned loan amount is Rs\. ([\d,]+)/.exec(text)?.[1]);
  const fee = amount(line?.[1]);
  const received = amount(/borrower will receive Rs\. ([\d,]+)/.exec(text)?.[1]);
  const clause = `Processing fee. ${line?.[0]}`;
  if (!line || !text.includes(clause) || !(borrowed - fee === received)) throw new Error("The sample agreement's figures do not add up.");
  return {
    fee: rupees(fee), clause, line: line[0],
    rounds: [borrowed, ...OTHER_LOANS].map((loan) => ({
      borrowed: rupees(loan), received: rupees(loan - fee), sum: `${rupees(loan)} − ${rupees(fee)} = ${rupees(loan - fee)}`,
    })),
  };
}

export const opening = readOpening(publicDocs["udaan-loan-v1"].terms);

export const roundAt = (round: number): Round => opening.rounds[round % opening.rounds.length]!;

export function choicesFor(round: number, yes = "Yes, I understood"): readonly { choice: Choice; label: string }[] {
  const { borrowed, received } = roundAt(round);
  const amounts = [{ choice: "borrowed" as const, label: borrowed }, { choice: "received" as const, label: received }];
  return [...(round % 2 ? amounts.toReversed() : amounts), { choice: "yes", label: yes }];
}

/** "yes" is also what pressing the locked button says. Only the right amount opens it. */
export function answer(step: Step, choice: Choice | "next"): Step {
  if (step.phase === "explain") return choice === "next" ? { ...START, round: step.round + 1 } : step;
  if (step.phase === "open" || choice === "next") return step;
  if (choice === "yes") return { ...step, isPressed: true };
  return { round: step.round, phase: choice === "received" ? "open" : "explain", isPressed: false };
}

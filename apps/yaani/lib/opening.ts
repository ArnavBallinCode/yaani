// The guess on the homepage's first screen. Every figure comes from the sample agreement, and has to add up.
import { publicDocs } from "@yaani/core";

export type Guess = "borrowed" | "received" | "unsure";

export interface Opening {
  borrowed: string;
  fee: string;
  received: string;
  sum: string;
  /** The part of the agreement shown on the page. */
  clause: string;
  /** The sentence in it that the character marks. */
  line: string;
}

const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

export function readOpening(terms: string): Opening {
  const text = terms.replace(/^\d+\. /gm, "").replaceAll("\n", " ");
  const line = /A processing fee of Rs\. ([\d,]+),[^.]*?before payment\./.exec(text);
  const amount = (found: string | undefined) => Number(found?.replaceAll(",", ""));
  const borrowed = amount(/sanctioned loan amount is Rs\. ([\d,]+)/.exec(text)?.[1]);
  const fee = amount(line?.[1]);
  const received = amount(/borrower will receive Rs\. ([\d,]+)/.exec(text)?.[1]);
  const clause = text.includes("Processing fee.") ? text.split(" Interest.")[0]! : "";
  if (!line || !clause.includes(line[0]) || !(borrowed - fee === received)) throw new Error("The sample agreement's figures do not add up.");
  return {
    borrowed: rupees(borrowed), fee: rupees(fee), received: rupees(received),
    sum: `${rupees(borrowed)} − ${rupees(fee)} = ${rupees(received)}`,
    // The amount received is the answer, so the page stops before the sentence that gives it away.
    clause: clause.slice(0, clause.indexOf(line[0]) + line[0].length), line: line[0],
  };
}

export const opening = readOpening(publicDocs["udaan-loan-v1"].terms);

export function replyTo(guess: Guess): string {
  const cut = `The ${opening.fee} fee is cut before the money is sent.`;
  if (guess === "received") return `That's right. ${cut}`;
  if (guess === "borrowed") return `That's the amount you borrow. ${cut}`;
  return `The answer is in the marked line. ${cut}`;
}

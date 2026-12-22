import type { Amount } from "../amounts";
import { normaliseWord } from "../amounts/normalise";

/** Cuts an answer where one statement ends and the next begins. "so" and "because" cut like a full stop. */
const CONNECTIVES = new Set(
  ("because so since but and then therefore which hence कि क्योंकि इसलिए इसलिये तो लेकिन मगर और यानी यानि मतलब जो पर " +
    "kyunki kyonki kyuki isliye toh lekin magar aur jo yaani yani matlab")
    .split(" ")
    .map(clean),
);

/** Lower case, no nukta, one spelling for nasal signs and for English contractions. */
export function clean(text: string): string {
  return normaliseWord(text)
    .replace(/ँ/g, "ं")
    .replace(/\bcan(?:['’]?t|not)\b/g, "can not")
    .replace(/\bwon['’]?t\b/g, "will not")
    .replace(/\bain['’]?t\b/g, "is not")
    .replace(/\b(do|does|did|is|was|were|are|would|should|could|has|have)n['’]?t\b/g, "$1 not")
    .replace(/['’]/g, "");
}

/** Matches whole words in a phrase built by `phrase`. JavaScript's \b does not know Devanagari. */
export function words(alternatives: string): RegExp {
  return new RegExp(`(?<= )(?:${clean(alternatives)})(?= )`, "u");
}

export const phrase = (tokens: readonly string[]): string => ` ${tokens.join(" ")} `;

export interface AnswerText {
  readonly raw: string;
  /** Rupee amounts only. */
  readonly amounts: readonly Amount[];
  /** Every number, including counts of months and so on. */
  readonly numbers: readonly Amount[];
  /** The whole answer without punctuation. "@0" stands for the first rupee amount, here and in `clauses`. */
  readonly all: string;
  readonly clauses: readonly string[];
}

const isRupees = ({ unit }: Amount): boolean => unit === "INR" || unit === "none";

export function parseAnswer(raw: string, numbers: readonly Amount[]): AnswerText {
  const amounts = numbers.filter(isRupees);
  let masked = "";
  let end = 0;
  for (const number of numbers) {
    const index = amounts.indexOf(number);
    masked += raw.slice(end, number.start) + (index < 0 ? number.text.replace(/[,.]/g, "") : ` @${index} `);
    end = number.end;
  }
  masked = clean(masked + raw.slice(end)).replace(/\b(rs|re|inr)\s*\./g, "$1 ").replace(/(\d)\s*%/g, "$1 percent");
  const tokens = [...masked.matchAll(/@\d+|[\p{L}\p{M}\p{N}₹]+|[,.;:!?।\n—–]+/gu)].map(([token]) =>
    /^[,.;:!?।\n—–]/.test(token) ? "|" : token,
  );
  const clauses: string[][] = [[]];
  tokens.forEach((token) => {
    if (token === "|" || CONNECTIVES.has(token)) clauses.push([]);
    else clauses.at(-1)!.push(token);
  });
  return {
    raw,
    amounts,
    numbers,
    all: phrase(tokens.filter((token) => token !== "|")),
    clauses: clauses.filter((clause) => clause.length > 0).map(phrase),
  };
}

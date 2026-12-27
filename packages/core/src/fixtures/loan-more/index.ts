// Server only: these lines hold the answers.
import type { CheckVersion, Localized, MoreCheckLang } from "../../types";
import { formatNumber, percentOf } from "../calc";
import { loanFixture, resultHeadline } from "../server";
import { bn } from "./bn";
import { gu } from "./gu";
import { kn } from "./kn";
import { ml } from "./ml";
import { od } from "./od";
import { pa } from "./pa";
import { ta } from "./ta";
import { te } from "./te";
import type { LoanWords } from "./words";

const WORDS: Readonly<Record<MoreCheckLang, LoanWords>> = { bn, gu, kn, ml, od, pa, ta, te };

/** Everything a check says or shows in one language. */
export interface CheckLines {
  readonly script: (key: string) => string;
  /** The pen's note, or the spoken words that set it off. */
  readonly pen: (words: string | Localized) => string;
  readonly step: (id: string) => string;
  readonly fact: (id: string) => string;
  readonly headline: (guess: number | null) => string;
  readonly readBack: (amount: number) => string;
  readonly unit: (unit: "months" | "days") => string;
}

const { facts, steps } = loanFixture;
const checkOf = (id: string): Readonly<Record<"first" | "retry", CheckVersion>> => {
  const step = steps.find((next) => next.id === id);
  if (step?.kind !== "check") throw new Error(`The loan has no check called ${id}`);
  return step;
};
const neededIn = ({ topic }: CheckVersion): number => {
  if (topic.kind !== "course_fee") throw new Error("This question is not about a course fee");
  return topic.needed;
};
const cover = checkOf("check1");
const charge = checkOf("check2");

const FIGURES: Readonly<Record<string, number>> = {
  amount: facts.amount.value, fee: facts.fee.value, received: facts.received.value, months: facts.months.value,
  instalment: facts.instalment.value, total: facts.totalRepaid.value, cost: facts.totalCost.value, late: facts.lateCharge.value,
  close: percentOf(facts.closePercent.value, 100),
  needed: neededIn(cover.first), short: cover.first.truth, needed2: neededIn(cover.retry), short2: cover.retry.truth,
  charges: charge.first.truth, charges2: charge.retry.truth,
};

function fill(text: string, more: Readonly<Record<string, number>> = {}): string {
  return text.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = more[name] ?? FIGURES[name];
    if (value === undefined) throw new Error(`There is no figure called ${name}`);
    return formatNumber(value);
  });
}

function lineIn(lines: Readonly<Record<string, string>>, key: string): string {
  const line = lines[key];
  if (line === undefined) throw new Error(`The sample loan has no line called ${key}`);
  return fill(line);
}

/** The sample loan's check in Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil or Telugu. */
export function loanIn(lang: MoreCheckLang): CheckLines {
  const words = WORDS[lang];
  return {
    script: (key) => lineIn(words.scripts, key),
    // Amounts and sums are written the same way everywhere.
    pen: (said) => {
      const english = typeof said === "string" ? said : said.en;
      return /[a-z]/i.test(english) ? lineIn(words.pen, english) : english;
    },
    step: (id) => lineIn(words.steps, id),
    fact: (id) => lineIn(words.facts, id),
    headline: (guess) => {
      const { case: found, difference } = resultHeadline(loanFixture, guess);
      return fill(words.headlines[found], { difference });
    },
    readBack: (said) => fill(words.readBack, { said }),
    unit: (unit) => words.units[unit],
  };
}

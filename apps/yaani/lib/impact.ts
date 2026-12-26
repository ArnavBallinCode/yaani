import { money } from "./loan-text";
import type { SummaryLang } from "./summary-view";

export const STUDY_ID = "yaani-loans-v2";

// Both offers pay out the same amount. B has smaller payments for longer
// on both sheets, but only on Y does it cost less overall.
const sheets = {
  x: { loan: 50000, fee: 1500, late: 300, a: [4600, 12], b: [3200, 18] },
  y: { loan: 60000, fee: 2500, late: 400, a: [5500, 13], b: [3800, 18] },
} as const;

export type Order = "xy" | "yx";
export const orderFor = (requested: string | null): Order =>
  requested === "xy" || requested === "yx" ? requested : Math.random() < 0.5 ? "xy" : "yx";

export const topics = ["credit", "late", "cheaper"] as const;
type Topic = typeof topics[number];
type Choice = { options: string[]; answer: string; working: string };

export function sheet(order: Order, round: "before" | "after") {
  const x = (order === "xy") === (round === "before");
  const terms = x ? sheets.x : sheets.y;
  const { loan, fee, late, a, b } = terms;
  const credit = loan - fee;
  const totalA = a[0] * a[1], totalB = b[0] * b[1];
  const questions: Record<Topic, Choice> = {
    credit: {
      options: (x ? [loan, credit, loan + fee] : [credit, loan + fee, loan]).map(money),
      answer: money(credit),
      working: `${money(loan)} − ${money(fee)} = ${money(credit)}`,
    },
    late: {
      options: (x ? [late * 2, late, late * 3] : [late * 3, late, late * 2]).map(money),
      answer: money(late * 2),
      working: `2 × ${money(late)} = ${money(late * 2)}`,
    },
    cheaper: {
      options: ["A", "B"],
      answer: totalA < totalB ? "A" : "B",
      working: `A · ${money(a[0])} × ${a[1]} = ${money(totalA)}\nB · ${money(b[0])} × ${b[1]} = ${money(totalB)}`,
    },
  };
  return { terms, questions };
}

export type Sheet = ReturnType<typeof sheet>;

// Only per-topic outcomes survive a round. Missing or malformed choices never count.
export function measure({ questions }: Sheet, choices: FormData, seconds: number) {
  const outcome = (topic: Topic) => {
    const values = choices.getAll(topic);
    const value = values[0];
    if (values.length !== 1 || typeof value !== "string") return null;
    if (value === "?") return "unsure";
    if (!questions[topic].options.includes(value)) return null;
    return value === questions[topic].answer ? "correct" : "incorrect";
  };
  const credit = outcome("credit"), late = outcome("late"), cheaper = outcome("cheaper");
  if (!credit || !late || !cheaper) return null;
  return {
    credit, late, cheaper, assisted: choices.has("assisted"), seconds: Math.round(seconds),
    correct: [credit, late, cheaper].filter(result => result === "correct").length,
  };
}

export type Score = NonNullable<ReturnType<typeof measure>>;
export function studyFile(language: SummaryLang, order: Order, before: Score, after: Score) {
  return JSON.stringify({ study: STUDY_ID, language, order, before, after }, null, 2);
}

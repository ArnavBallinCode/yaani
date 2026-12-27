import { fromSchedule } from "@/lib/ask-schedule";

// A fictional illustration. No part of a participant's agreement or recording is used.
export const SAMPLE_TERMS = `Annualised Premium ₹ 50,000.00
Premium Paying Term 12 Years
Premium Paying Frequency Annual
Policy Term 24 Years
Annual Survival Benefit ₹ 48,250.50
Payout Period Last 12 years of policy term
Survival Benefits are payable at the end of the policy year.
A policy surrendered in the third year pays 35% of the total premiums paid.`;

export const START_YEAR = "2019";

export async function fieldExample() {
  const ask = (question: string) => fromSchedule(null, SAMPLE_TERMS, question, "en", { today: "2026-12-28", start: START_YEAR });
  const question = "When can I cash out my policy?";
  const reply = await ask(question);
  if (!reply?.choices || !reply.line) throw new Error("The sample needs two distinct payout choices.");
  const answers = await Promise.all(reply.choices.map(async (choice) => {
    const result = await ask(choice);
    if (!result?.line || !result.quotes.length) throw new Error("The sample needs an explanation and its source.");
    return { choice, text: result.line.text, quotes: result.quotes };
  }));
  return { question, prompt: reply.line.text, answers };
}

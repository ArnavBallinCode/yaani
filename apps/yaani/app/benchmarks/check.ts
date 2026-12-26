"use server";

import { grade, loanFixture } from "@yaani/core/server";

// Only the fixed amount question, without Prism, a session or a way to issue a token.
export async function checkAnswer(original: string) {
  if (typeof original !== "string" || original.length > 200 || !original.trim()) return "unclear";
  const step = loanFixture.steps.find(step => step.id === "check2")!;
  return grade({ question: step.first, version: "first", isFollowUp: false, original, lang: "en" }).verdict;
}

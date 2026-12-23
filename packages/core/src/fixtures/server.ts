// Server only: facts, truths, grading data and lines that reveal answers. Never import this from browser code.
import type { HeadlineCase, Localized, SampleId, Script, ServerFixture } from "../types";
import { draft, formatNumber, rupees } from "./calc";
import { gymFixture } from "./server-gym";
import { loanFixture } from "./server-loan";

export { gymFixture, loanFixture };

export const serverFixtures: Readonly<Record<SampleId, ServerFixture>> = {
  "udaan-loan-v1": loanFixture,
  "dumroo-gym-v1": gymFixture,
};

/** Replies that fit any document. */
export const commonScripts = {
  correct: draft("That's right.", "बिल्कुल सही।", "अगदी बरोबर."),
  ack_only: draft(
    "Great. Tell me in your own words so we're both sure.",
    "अच्छा। अब अपने शब्दों में बताइए, ताकि पक्का हो जाए।",
    "छान. आता तुमच्या शब्दांत सांगा, म्हणजे खात्री होईल.",
  ),
  look: draft("One moment. Look at this line carefully.", "एक मिनट, ये लाइन ध्यान से देखिए।", "एक मिनिट, ही ओळ नीट बघा."),
  dont_know: draft("That's fine. Let me explain it another way.", "कोई बात नहीं। मैं दूसरे तरीक़े से समझाती हूँ।", "काही हरकत नाही. मी वेगळ्या पद्धतीने समजावते."),
  unclear: draft(
    "I couldn't hear that clearly. Try again, or type it.",
    "ठीक से सुनाई नहीं दिया। फिर से बोलिए, या लिख दीजिए।",
    "नीट ऐकू आलं नाही. पुन्हा बोला, किंवा टाइप करा.",
  ),
  /** After `unclear`, when an amount was said but not understood. Code always understands a bare amount. */
  just_amount: draft("Please say just the amount, in rupees.", "सिर्फ़ रकम बताइए, रुपये में।", "फक्त रक्कम सांगा, रुपयांमध्ये."),
  not_covered: draft("This document doesn't say. A person can help you with that.", "इस काग़ज़ में ये नहीं लिखा है। इसमें कोई इंसान आपकी मदद कर सकता है।", "या कागदात हे लिहिलेलं नाही. यात एखादी व्यक्ती तुमची मदत करू शकते."),
  needs_help: draft(
    "Let's get a person to go through this with you before you agree.",
    "मंज़ूरी देने से पहले, किसी इंसान से ये बात समझ लीजिए।",
    "मंजुरी देण्याआधी, हे एखाद्या व्यक्तीकडून समजून घ्या.",
  ),
} as const satisfies Record<string, Script>;

/**
 * Compares the guess with the truth and writes the result line.
 * A guess within 1% counts as right: "76 thousand" for ₹76,400, but not ₹75,000, because Yaani tells the person "that's right".
 * A document without a guess step always gets its `no_number` line.
 */
export function resultHeadline({ steps, headlines }: Pick<ServerFixture, "steps" | "headlines">, guess: number | null): { case: HeadlineCase; text: Localized } {
  const guessStep = steps.find((step) => step.kind === "guess");

  let headline: HeadlineCase;
  let difference = 0;
  if (!guessStep || guess === null || !Number.isFinite(guess)) headline = "no_number";
  else if (Math.abs(guess - guessStep.truth) * 100 <= guessStep.truth) headline = "right";
  else {
    headline = guess > guessStep.truth ? "expected_more" : "expected_less";
    difference = Math.abs(guess - guessStep.truth);
  }

  const { en, hi, mr } = headlines[headline].text;
  return {
    case: headline,
    text: {
      en: en.replace("{difference}", () => rupees(difference)),
      hi: hi.replace("{difference}", () => `${formatNumber(difference)} रुपये`),
      mr: mr.replace("{difference}", () => `${formatNumber(difference)} रुपये`),
    },
  };
}

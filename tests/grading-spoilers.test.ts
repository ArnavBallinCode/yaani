import { expect, test } from "vitest";
import { gradeCase, helpful, passing } from "./grading-set";

/** Changes that make any right answer wrong or unclear, in English, Hindi and Marathi. */
const SPOILERS: Record<string, (answer: string, amount: string) => string[]> = {
  "a negation": (answer, amount) => [
    `It is not true that ${answer}`, `${answer} is wrong`,
    `${answer} नहीं`, `${answer}, नहीं`, `${answer} नाही`, `${answer}, नाही`, `${answer} चुकीचं आहे`, `${answer} खरं नाही`,
    ...(answer.includes(amount) ? [answer.replace(amount, `not ${amount}`), answer.replace(amount, `without ${amount}`)] : []),
  ],
  "a different person": (answer, amount) => [
    `My brother says ${answer}`, `My brother pays, ${answer}`, `${answer}, my brother will pay it`, `${answer}, brother pays ${amount}`, `${answer}, भाई देगा`, `${answer}, भाऊ देईल`, `भाऊ ${answer}, तो भरेल`,
  ],
  "money coming back": (answer, amount) => [
    `${answer}, I will get it back`, `${answer} and I will get ${amount} back`, `I will get ${amount} back, ${answer}`, `${answer} refund`, `${answer} वापस मिलेंगे`, `${answer} परत मिळतील`, `${answer}, नंतर परत येतील`,
  ],
  "a second conflicting amount": (answer) => [
    `${answer} or 5,000`, `${answer}, 5,000`, `5,000, ${answer}`, `${answer} and 5,000`, `${answer} या 5,000`, `${answer} किंवा 5,000`, `${answer} की 5,000`, `${answer} आणि 5,000`,
  ],
  "a correction to a wrong amount": (answer) => [
    `${answer}, no, 5,000`, `${answer}, sorry, 5,000`, `${answer}, wait, 5,000`, `${answer} no 5,000`, `${answer}, नहीं, 5,000`, `${answer}, नाही, 5,000`, `${answer} नाही पाच हजार`,
  ],
};
test.each(Object.entries(SPOILERS))("%s stops every right answer", (_, spoil) => {
  const passed = passing.flatMap(({ c, got }) => {
    // The spoiled text stands alone, so a translation that still looks right cannot hide what it says.
    const texts = [c.original, c.english ?? c.original];
    const amount = /[\d,]*\d/.exec(c.original)?.[0] ?? String(got.matchedAmount ?? 5000);
    return texts
      .flatMap((text) => spoil(text, amount))
      .filter((original) => gradeCase({ ...c, original, english: undefined }, helpful(c)).verdict === "correct");
  });
  expect(passed).toEqual([]);
});

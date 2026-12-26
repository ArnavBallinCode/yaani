import { expect, test } from "vitest";
import { loanFixture } from "../fixtures/server-loan";
import { grade } from "../grade";

const step = loanFixture.steps.find(s => s.id === "check2")!;
type Example = ["en" | "hi" | "mr", string, "first" | "retry"];
const check = (lang: Example[0], original: string, version: Example[2]) =>
  grade({ question: step[version], version, lang, original, isFollowUp: false, prism: { reason_match: 1 } }).verdict;

const repeats: Example[] = [
  ["en", "I think it is 1000. Total 1000.", "first"],
  ["en", "A thousand. In total one thousand rupees.", "first"],
  ["en", "One thousand. That's 1000.", "first"],
  ["en", "It's 1,500. Just 1500.", "retry"],
  ["en", "1,500 rupees. Yes, total 1,500.", "retry"],
  ["hi", "हज़ार रुपये। कुल 1000 रुपये।", "first"],
  ["hi", "पंद्रह सौ रुपये। हाँ, 1500 रुपये ज्यादा देने होंगे।", "retry"],
  ["mr", "हजार रुपये. हो, एक हजार रुपये जास्त.", "first"],
  ["mr", "पंधराशे रुपये. एकूण दीड हजार रुपये.", "retry"],
  ["en", "It will be 1000. Five hundred times two.", "first"],
  ["en", "1,500. Three times 500.", "retry"],
  ["en", "One thousand. 500 plus 500.", "first"],
];

test.each(repeats)("the exact total can come first in %s — %s", (lang, text, version) => {
  expect(check(lang, text, version)).toBe("correct");
  expect(check(lang, text, version === "first" ? "retry" : "first")).not.toBe("correct");
});

const held: Example[] = [
  ["en", "1000, 1000.", "first"],
  ["en", "1000 extra. 1000 extra.", "first"],
  ["en", "1000, and 1000.", "first"],
  ["en", "1000. Another 1000.", "first"],
  ["en", "1000. Yes, 1000 each.", "first"],
  ["en", "1000 per payment. Total 1000.", "first"],
  ["en", "1000. Yes, 1000 extra for each one.", "first"],
  ["en", "1000. Not 1000.", "first"],
  ["en", "1000, or just 1000?", "first"],
  ["en", "1000. In total 1010.", "first"],
  ["en", "990. Total 990.", "first"],
  ["en", "I guess 1000. Total 1000.", "first"],
  ["en", "1000. Maybe 1000.", "first"],
  ["en", "1000. Plus 500 times two.", "first"],
  ["en", "1000. Another 500 plus 500.", "first"],
  ["en", "1000. Five hundred times three.", "first"],
  ["en", "1500. Three times 500?", "retry"],
  ["en", "1,500. Five hundred plus five hundred.", "retry"],
  ["en", "1499. 500 times three.", "retry"],
  ["hi", "1000। हाँ, 1000 हर बार।", "first"],
  ["hi", "1000। कुल 1000 और।", "first"],
  ["hi", "1000। हाँ, 1001 रुपये।", "first"],
  ["mr", "हजार रुपये. एकूण हजार बहुतेक.", "first"],
  ["mr", "पंधराशे रुपये. प्रत्येक हप्त्याला पंधराशे रुपये.", "retry"],
];

test.each(held)("a second charge, conflict or doubt stays locked in %s — %s", (lang, text, version) => {
  expect(check(lang, text, version)).not.toBe("correct");
});

test("both the original and the translation must describe the same total", () => {
  const judge = (english: string) => grade({
    question: step.first, version: "first", lang: "hi", original: "हज़ार रुपये। कुल 1000 रुपये।",
    english, isFollowUp: false,
  }).verdict;
  expect(judge("1000. Total 1000.")).toBe("correct");
  expect(judge("1000. Total 1010.")).not.toBe("correct");
  expect(judge("1000. Another 1000.")).not.toBe("correct");
});

import { expect, test } from "vitest";
import { loanFixture } from "../fixtures/server-loan";
import { grade } from "../grade";

type Language = "en" | "hi" | "mr";
const step = loanFixture.steps.find(s => s.id === "check1")!;
const accepts = (lang: Language, original: string) => grade({
  lang, original, question: step.first, version: "first", isFollowUp: false,
  prism: { reason_match: 1, no: 1 },
}).verdict === "correct";

// A person may switch language between clauses, or even mid-sentence.
const phrases: [Language, string][] = [
  ["en", "No. 3600 sabse pehle kaat lete hai. Account mein 76400 aayega."],
  ["en", "No, 3600 rupaye pehle hi kat jaate. 76400 hi bachta."],
  ["en", "No. Processing fee gets cut. 76400 reaches me, 80000 nahi."],
  ["en", "Full fee nahi de payega. 76400 aayega after 3600 processing fee cut."],
  ["en", "Course fee 80000 hai, but loan amount 76400 aayega after 3600 cut. 3600 kam hai."],
  ["en", "It's short. 3600 processing fee deduct hota before the money hits my account, so 76400 only."],
  ["en", "No. 76400 aayega ultimately. 3600 processing fee lag gaya. 80000 se kam reh gaya."],
  ["hi", "पैसे पूरे नहीं आते। 3600 कटने से 76400 खाते में आते, 80000 की जगह।"],
  ["hi", "सिर्फ 76400 रुपये आते हैं। 80000 में से 3600 कट गया। पूरा नहीं होता।"],
  ["hi", "नहीं। 3600 fee कटती, तो 76400 आते। 80000 पूरा नहीं।"],
  ["hi", "नहीं होगा। 3600 कम पड़ेंगे, वो काट लेंगे ना पहले ही।"],
  ["mr", "पूर्ण फी नाही मिळणार, 76400 अकाउंटला येतील आणि 3600 कमी आहेत."],
  ["mr", "3600 रुपये प्रोसेसिंग फी गेल्यावर फक्त 76400 जमा होतात, मग 3600 कमी पडतील."],
  ["mr", "3600 रुपये कट झाल्यामुळे फक्त 76400 जमा होतात, मग पूर्ण फी भरता येणार नाही."],
  ["mr", "नाही होणार. 3600 रुपये कमी पडतील, कारण ते कापून घेतात."],
];

test.each(phrases)("keep the amounts in their roles in %s — %s", (lang, text) => {
  expect(accepts(lang, text)).toBe(true);
  expect(accepts(lang, text + "?")).toBe(false);
  for (const match of text.matchAll(/\d+/g)) {
    for (const value of ["3600", "76400", "80000", "9000"]) {
      if (value === match[0]) continue;
      const changed = text.slice(0, match.index) + value + text.slice(match.index + match[0].length);
      expect(accepts(lang, changed), "swapped an amount at " + match.index).toBe(false);
    }
  }
});

test.each([
  "No. 76400 reaches mein, 80000 nahi.",
  "नहीं, 76400 reaches में",
  "No. Maybe 76400 reaches me, 80000 nahi.",
  "76400 reaches me, but is the fee 3600?",
  "पैसे पूरे नहीं आते। 3600 कटने से 76400 खाते में आते, 78000 की जगह।",
  "3600 रुपये प्रोसेसिंग फी गेल्यावर फक्त 76000 जमा होतात, मग 3600 कमी पडतील.",
  "3600 रुपये कट झाल्यामुळे फक्त 76400 जमा होतात, कदाचित.",
])("unfinished phrases, uncertainty and conflicting amounts stay locked — %s", text => {
  for (const lang of ["en", "hi", "mr"] as const) expect(accepts(lang, text)).toBe(false);
});

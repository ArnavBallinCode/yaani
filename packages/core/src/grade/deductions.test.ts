import { expect, test } from "vitest";
import { loanFixture } from "../fixtures/server-loan";
import { grade } from "../grade";

const step = loanFixture.steps.find(s => s.id === "check1")!;
type Script = ["en" | "hi" | "mr", string];
const check = (lang: Script[0], original: string, version: "first" | "retry" = "first") =>
  grade({ question: step[version], version, lang, original, isFollowUp: false, prism: { reason_match: 1, no: 1 } }).verdict;

const right: Script[] = [
  ["en", "Cannot pay full fee. Processing fee is deducted, so I get 76400 only."],
  ["en", "No sir, cannot. Only 76,400 will reach me after the fee cut."],
  ["en", "No, 3600 short. 80000 loan minus 3600 fee equals 76400."],
  ["en", "The 80000 loan minus the 3600 processing fee leaves 76400 in my account."],
  ["en", "80000 loan means 76400 in hand. I need to add 3600 myself."],
  ["en", "Loan 80000 hai, but 3600 processing fee kat ke 76400 aayega. Toh 3600 short rehta hai."],
  ["en", "As a fee, 3,600 rupees will be cut. Therefore, only 76,400 rupees will come into the account."],
  ["en", "No, 3600 rupees will be cut as the fee. Because of that, only 76400 rupees will come into the account."],
  ["en", "No, as a processing fee, 3,600 rupees will be cut, so 76,400 rupees will come."],
  ["en", "No, 3600 rupees will be cut as the fee, 76,400 rupees will come into the account."],
  ["en", "The bank cuts 3,600. Because of this I get 76,400 only."],
  ["hi", "नहीं सर, 80,000 की जगह सिर्फ 76,400 आते हैं।"],
  ["hi", "लोन 80,000 का है, पर 3,600 कट के 76,400 ही खाते में आते। वो 3,600 का गैप रह जाता।"],
  ["hi", "80,000 का लोन है, पर 3,600 फीस कटने से 76,400 मिलते। बाकी 3,600 हमें देना पड़ेगा।"],
  ["hi", "नहीं, 3600 कट गए। खाते में 76400 आते हैं। पूरी फीस नहीं भरी जाएगी।"],
  ["mr", "नाही, ८०,००० मधून ३,६०० आधीच गेले तर ७६,४०० उरतात, म्हणजे ३,६०० कमी."],
  ["mr", "नाही जमणार. फी कापून फक्त ७६४०० येतील खात्यात."],
  ["mr", "नाही, लोनचे ७६४०० अकाउंटला येतील, ८०००० नाही, म्हणजे ३६०० कमी."],
  ["mr", "प्रोसेसिंग फी कापून फक्त ७६४०० येतील. कमी पडतील पैसे."],
];

test.each(right)("a declaration or deduction in %s — %s", (lang, text) =>
  expect(check(lang, text)).toBe("correct"));

const held: Script[] = [
  ["en", "Cannot pay full fee? I get 76,400."],
  ["en", "Cannot I pay the full fee with 76400"],
  ["en", "Can I pay full fee? Processing fee is deducted, so I get 76400."],
  ["en", "No sir, cannot. Only 3600 will reach me after the fee cut."],
  ["en", "No sir, cannot. Maybe 76400."],
  ["en", "As a fee, 76,400 rupees will be cut. Because of that, only 3,600 rupees will come."],
  ["en", "As a fee, 76,400 rupees will come."],
  ["en", "3,600 rupees will be cut. Because of that, 80,000 rupees will come."],
  ["en", "Because of that, 3,600 rupees will come."],
  ["en", "No, 3600 short. 80000 loan minus 3600 fee equals 76500."],
  ["en", "No, 3600 short. 80000 loan minus 76400 fee equals 3600."],
  ["en", "80000 loan means 3600 in hand. 3600 short."],
  ["en", "80000 loan minus 3600 fee means 76400 in hand. It covers the course."],
  ["hi", "नहीं, 76,400 की जगह सिर्फ 80,000 आते हैं।"],
  ["hi", "नहीं, 80,000 की जगह सिर्फ 3,600 आते हैं।"],
  ["hi", "नहीं, 80,000 की जगह सिर्फ 76,400 आते हैं क्या?"],
  ["hi", "नहीं, 3,600 की जगह सिर्फ 76,400 आते हैं।"],
  ["mr", "नाही, ८०,००० मधून ७६,४०० आधीच गेले तर ३,६०० उरतात, म्हणजे ३,६०० कमी."],
  ["mr", "नाही जमणार. फी कापून फक्त ३६०० येतील खात्यात."],
];

test.each(held)("a question, guess or inconsistent credit stays locked in %s — %s", (lang, text) =>
  expect(check(lang, text)).not.toBe("correct"));

test("the deposit stays fixed when a new course price changes the shortfall", () => {
  const answer = (gap: number) => `80000 loan minus 3600 fee equals 76400. I am ${gap} short.`;
  expect(check("en", answer(1600), "retry")).toBe("correct");
  expect(check("en", answer(3600), "retry")).not.toBe("correct");
});

test("the principal, processing fee, credit and gap must all match, even if the subtraction balances", () => {
  for (const loan of [80000, 78000, 79999]) {
    for (const fee of [3600, 3601, 1600, 76400]) {
      for (const net of [76400, 3600, 76399, loan - fee]) {
        for (const version of ["first", "retry"] as const) {
          const gap = version === "first" ? 3600 : 1600;
          for (const short of [3600, 1600]) {
            const text = `${loan} loan minus ${fee} processing fee equals ${net}. I am ${short} short.`;
            expect(check("en", text, version) === "correct")
              .toBe(loan === 80000 && fee === 3600 && net === 76400 && short === gap);
          }
        }
      }
    }
  }
});

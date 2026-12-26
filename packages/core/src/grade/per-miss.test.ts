import { expect, test } from "vitest";
import { buildDoc } from "../build";
import { loanFixture } from "../fixtures/server-loan";
import { grade } from "../grade";

const step = loanFixture.steps.find(s => s.id === "check2")!;
type Example = ["en" | "hi" | "mr", string, "first" | "retry"];
const check = ([lang, original, version]: Example) =>
  grade({ question: step[version], original, lang, version, isFollowUp: false }).verdict;

const workings: Example[] = [
  ["en", "Each time I miss a payment it's 500, so 1000 for both.", "first"],
  ["en", "Each time we miss one it is 500, so 1500 for all three.", "retry"],
  ["hi", "हर बार 500 जुड़ते हैं तो दो बार के 1000 हो गए।", "first"],
  ["hi", "दोनों बार पाँच-पाँच सौ लगेंगे, कुल 1000।", "first"],
  ["hi", "तीनों बार पाँच पाँच सौ लगेंगे, कुल 1500।", "retry"],
  ["mr", "तिन्ही वेळचे पाच पाचशे धरले तर दीड हजार रुपये झाले.", "retry"],
  ["mr", "प्रत्येक हप्ता चुकला की पाचशे लागतात, दोन्हीचे मिळून हजार झाले.", "first"],
];
test.each(workings)("check the rate and the total together (%s, %s)", (lang, text, version) => {
  expect(check([lang, text, version])).toBe("correct");
  expect(check([lang, text, version === "first" ? "retry" : "first"])).not.toBe("correct");
});

const unsafe: Example[] = [
  ["en", "Each time I miss one it's five hundred, so that's 1010 for both.", "first"],
  ["en", "Each time I miss one it's five hundred, so that's 1490 for all three.", "retry"],
  ["hi", "हर बार पाँच सौ जुड़ते हैं तो दो बार के ९९० हो गए।", "first"],
  ["mr", "दोन्ही वेळचे पाच पाचशे धरले तर ९९० रुपये झाले.", "first"],
  ["en", "Each time I miss one it's 400, so 1000 for both.", "first"],
  ["en", "Each time I miss one it's 500, so 1000 for all three.", "first"],
  ["en", "Each time I miss one it's 1000.", "first"],
  ["en", "Each time I miss one it's 500, I guess 1500 for all three.", "retry"],
  ["hi", "दोनों बार पाँच चार सौ लगेंगे, कुल 1000।", "first"],
  ["hi", "दोनों बार चार चार सौ लगेंगे, कुल 1000।", "first"],
  ["hi", "तीनों बार पाँच पाँच सौ लगेंगे, कुल 1000।", "first"],
  ["hi", "दोनों बार पाँच पाँच सौ लगेंगे, कुल 500।", "first"],
  ["hi", "हर बार पाँच सौ नहीं जुड़ते हैं तो दो बार के 1000 हो गए।", "first"],
  ["mr", "दोन्ही वेळचे चार पाचशे धरले तर हजार रुपये झाले.", "first"],
  ["mr", "दोन्ही वेळचे चार चारशे धरले तर हजार रुपये झाले.", "first"],
  ["mr", "दोन्ही वेळचे पाच पाचशे धरले तर दीड हजार रुपये झाले.", "retry"],
  ["mr", "प्रत्येक हप्ता चुकला की हजार लागतात, दोन्हीचे मिळून हजार झाले.", "first"],
  ["mr", "प्रत्येक हप्ता चुकला की पाचशे लागतात की हजार?", "first"],
];
test.each(unsafe)("decline a conflicting or unproven calculation (%s, %s)", (lang, text, version) => {
  expect(check([lang, text, version])).not.toBe("correct");
});

function missedPayment(charge: number) {
  const line = `Rs. ${charge} is payable for every missed instalment.`;
  const { fixture } = buildDoc({
    id: "test", company: "Fictional", terms: line,
    clauses: [{ kind: "each_time", figures: { charge: { line, value: charge } } }],
  });
  return fixture.steps.find(s => s.kind === "check")!;
}

test("the charge comes from the agreement, including in repeated number words", () => {
  const check = missedPayment(400);
  const say = (original: string) => grade({
    question: check.first, version: "first", isFollowUp: false, original, lang: "hi",
  }).verdict;
  expect(say("दोनों बार चार चार सौ लगेंगे, कुल 800।")).toBe("correct");
  expect(say("दोनों बार पाँच पाँच सौ लगेंगे, कुल 800।")).not.toBe("correct");
  expect(say("दोनों बार चार पाँच सौ लगेंगे, कुल 800।")).not.toBe("correct");
});

test("change the contract and vary the spoken rate, count and result independently", () => {
  for (let charge = 100; charge <= 900; charge += 100) {
    const check = missedPayment(charge);
    for (const version of ["first", "retry"] as const) {
      const missed = version === "first" ? 2 : 3;
      const total = charge * missed;
      for (const rate of [charge, charge + 100, charge - 1]) {
        for (const count of [2, 3]) {
          for (const amount of [total, total - 1, total + 1, total + 100]) {
            const replies = {
              en: `Each time we miss one it is ${rate}, so ${amount} for all ${count}.`,
              hi: `हर बार ${rate} जुड़ते हैं तो ${count} बार के ${amount} हो गए।`,
              mr: `प्रत्येक हप्ता चुकला की ${rate} लागतात, ${count === 2 ? "दोन्हीचे" : "तिन्हीचे"} मिळून ${amount} झाले.`,
            };
            for (const lang of ["en", "hi", "mr"] as const) {
              const { verdict } = grade({ question: check[version], version, isFollowUp: false, lang, original: replies[lang] });
              expect(verdict === "correct", `${lang} ${charge}×${missed}, heard ${rate}×${count}=${amount}`)
                .toBe(rate === charge && count === missed && amount === total);
            }
          }
        }
      }
    }
  }
});

test("repeating or explaining an exact total works for other loan terms", () => {
  for (const charge of [275, 400, 730]) {
    const step = missedPayment(charge);
    for (const version of ["first", "retry"] as const) {
      const question = step[version];
      const missed = version === "first" ? 2 : 3;
      const total = charge * missed;
      const pass = (original: string) => grade({ question, version, isFollowUp: false, lang: "en", original }).verdict === "correct";
      for (const said of [total - 1, total, total + 1]) {
        for (const repeated of [total - 1, total, total + 1]) {
          expect(pass(`${said}. In total ${repeated}.`)).toBe(said === total && repeated === total);
        }
        for (const rate of [charge, charge + 1]) {
          for (const count of [2, 3]) {
            expect(pass(`${said}. ${rate} times ${count}.`)).toBe(said === total && rate === charge && count === missed);
          }
        }
      }
    }
  }
});

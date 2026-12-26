import { expect, test } from "vitest";
import { loanFixture } from "../fixtures/server-loan";
import { grade } from "../grade";

const step = loanFixture.steps.find(s => s.id === "check2")!;
type Example = ["en" | "hi" | "mr", string, "first" | "retry"];
const check = (lang: Example[0], original: string, version: Example[2]) =>
  grade({ question: step[version], version, lang, original, isFollowUp: false, prism: { reason_match: 1 } }).verdict;

const good: Example[] = [
  ["hi", "लोन 80000 का था। प्रोसेसिंग फीस 3600 कटी। खाते में 76400 मिले। दोनों का जुर्माना 1000 है।", "first"],
  ["hi", "मुझे खाते में 76400 रुपये मिले थे। दो किस्तों के लिए 1000 रुपये एक्स्ट्रा लगेंगे।", "first"],
  ["hi", "बैंक में 76400 आए। 3600 रुपये प्रोसेसिंग फीस थी। लेट फीस 1000 रुपये है।", "first"],
  ["mr", "कर्ज ८०००० होतं. प्रक्रिया शुल्क ३६०० होतं. खात्यात ७६४०० रुपये जमा झाले. एकूण दंड १००० रुपये आहे.", "first"],
  ["mr", "मला ७६४०० मिळाले. प्रोसेसिंग फी ३६०० होती. दंड १००० रुपये आहे.", "first"],
  ["mr", "माझ्या खात्यात ७६४०० जमा झाले. दोन हप्ते चुकले तर १००० रुपये जास्त द्यावे लागतील.", "first"],
  ["en", "I got 76400 in my bank account. Late fees are 1000 extra.", "first"],
  ["en", "My loan was approved for 80000. The processing fee was 3600. Late fees are 1000.", "first"],
  ["en", "1000 extra. They credited 76400 to my account.", "first"],
  ["en", "80000 was approved. 3600 was the processing fee. I received 76400 in my bank account. Two late payments cost 1000 extra.", "first"],
  ["en", "My account got 76400 after a 3600 processing charge. The extra charge is 1000.", "first"],
  ["en", "76400 reaches the account. Two instalments missed. 500 extra each. Total 1000.", "first"],
  ["en", "1000 extra. The 3600 processing fee is already cut from the 80000.", "first"],
  ["en", "76400 is what comes to the account. For three late payments, 1500 rupees extra.", "retry"],
  ["hi", "खाते में 76400 आए। लेट फीस 1000 है।", "first"],
  ["hi", "76400 मिले थे, पर लेट चार्ज 1500 है।", "retry"],
  ["mr", "खात्यात ७६४०० आले. एकूण दंड १००० रुपये आहे.", "first"],
];

test.each(good)("check earlier loan facts as well as the charge in %s — %s", (lang, text, version) => {
  expect(check(lang, text, version)).toBe("correct");
  expect(check(lang, text, version === "first" ? "retry" : "first")).not.toBe("correct");
});

const unclear: Example[] = [
  ["en", "80000 was approved. 76400 comes to the account. 1000.", "first"],
  ["en", "80000 comes to the account. 1000 extra.", "first"],
  ["en", "I got 76401 in my bank account. Late fees are 1000 extra.", "first"],
  ["en", "The processing fee is 76400. Late fees are 1000.", "first"],
  ["en", "1000 extra. The 80000 processing fee is already cut from the 3600.", "first"],
  ["en", "80000 approved. 500 extra each.", "first"],
  ["en", "76400 in my bank account. 1000 extra per instalment.", "first"],
  ["en", "80000 approved. Maybe 1000 extra.", "first"],
  ["en", "My account got 76400 after a 3601 processing charge. 1000 extra.", "first"],
  ["en", "3600 is the processing fee. 990 extra.", "first"],
  ["en", "I got 76400. 500 per instalment. Total 1000. Another 1000.", "first"],
  ["hi", "सत्तर हज़ार छह सौ चालीस मिले थे, पर लेट चार्ज पंद्रह सौ है।", "retry"],
  ["mr", "खात्यात ८०००० आले. एकूण दंड १००० रुपये आहे.", "first"],
];
test.each(unclear)("a conflicting or incomplete explanation stays locked in %s — %s", (lang, text, version) => {
  expect(check(lang, text, version)).not.toBe("correct");
});

test("change the loan, processing fee, deposit or total independently", () => {
  const original = step.first;
  if (original.topic.kind !== "late_charge") throw new Error("Expected the late payment question");
  for (const loan of [50_000, 80_000]) {
    const fee = loan === 50_000 ? 800 : 3600;
    const arrives = loan - fee;
    const disbursal = { loan, fee, arrives };
    const question = { ...original, topic: { ...original.topic, disbursal } };
    const reply = (a: number, b: number, c: number, d: number) =>
      `${a} approved. ${b} processing fee cut. ${c} in my account. Late fees are ${d} extra.`;
    for (const a of [loan - 1, loan, arrives]) {
      for (const b of [fee, fee + 1, arrives]) {
        for (const c of [arrives, loan, arrives + 1]) {
          for (const d of [1000, 999, 500]) {
            const result = grade({ question, version: "first", isFollowUp: false, lang: "en", original: reply(a, b, c, d) });
            expect(result.verdict === "correct").toBe(a === loan && b === fee && c === arrives && d === 1000);
          }
        }
      }
    }
    for (const facts of [undefined, { ...disbursal, fee: fee + 1 }]) {
      expect(grade({ question: { ...question, topic: { ...question.topic, disbursal: facts } }, version: "first",
        isFollowUp: false, lang: "en", original: reply(loan, fee, arrives, 1000) }).verdict).not.toBe("correct");
    }
  }
});

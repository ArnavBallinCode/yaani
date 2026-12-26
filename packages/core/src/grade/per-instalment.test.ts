import { expect, test } from "vitest";
import { loanFixture } from "../fixtures/server-loan";
import { grade } from "../grade";

const late = loanFixture.steps.find(s => s.id === "check2")!;
type Lang = "en" | "hi" | "mr";
type Version = "first" | "retry";
const passes = (lang: Lang, original: string, version: Version) =>
  grade({ question: late[version], version, lang, original, isFollowUp: false, prism: { reason_match: 1 } }).verdict === "correct";

// A rate is useful working, never enough by itself to answer a total-cost question.
const rates: [Lang, string][] = [
  ["en", "You miss 3 instalments, that's 500 extra per one. 1,500 extra total."],
  ["en", "At 500 extra per missed payment, that is 1,500."],
  ["hi", "उन तीन किश्तों पे 500-500 लगा। टोटल 1500।"],
  ["hi", "1500 रुपये। क्योंकि तीन बार 500-500 जुड़ गया।"],
  ["hi", "तीन किस्तें छूटीं, हर किस्त पर 500 जुड़ा। टोटल 1500।"],
  ["mr", "मी तीन instalment मिस केलेत. प्रत्येकला 500, तर एकूण 1500 रुपये एक्स्ट्रा लागतील."],
  ["mr", "एकूण 1500 रुपये एक्स्ट्रा द्यावे लागतील, प्रत्येक miss केलेल्या हप्त्याला 500."],
  ["mr", "प्रत्येक miss मागे 500. तीन मिस्ड म्हणजे 1500 एक्स्ट्रा."],
  ["mr", "तीन हप्ते चुकले, दंड आहे प्रत्येकाचा 500. एकूण 1500."],
  ["mr", "1500 रुपये जास्तीचे. तीन instalment miss केलेत, प्रत्येकी 500."],
];

test.each(rates)("each part of the calculation must agree in %s — %s", (lang, sentence) => {
  // Convert the formatted total separately so that editing the rate cannot edit the total.
  const phrase = sentence.replace(/1,?500/, "TOTAL").replaceAll("500", "RATE");
  const withAmounts = (rate: number, sum: number) => phrase.replaceAll("RATE", String(rate)).replace("TOTAL", String(sum));
  expect(passes(lang, withAmounts(500, 1500), "retry")).toBe(true);
  for (const wrong of [0, 499, 501, 1000, 1500, 2000]) expect(passes(lang, withAmounts(wrong, 1500), "retry")).toBe(false);
  for (const wrong of [500, 1000, 1499, 1501]) expect(passes(lang, withAmounts(500, wrong), "retry")).toBe(false);
  expect(passes(lang, withAmounts(500, 1500) + "?", "retry")).toBe(false);
});

const counted: [Lang, Version, string][] = [
  ["en", "first", "Two late ones means 1,000 rupees extra to pay."],
  ["mr", "first", "दोन इन्स्टॉलमेंट चुकली तर १००० रुपये एक्स्ट्रा लागतील."],
  ["mr", "first", "दोन इन्स्टॉलमेंट चुकल्या तर ५०० गुणिले दोन, म्हणजे १००० रुपये एक्स्ट्रा लागतात."],
  ["mr", "retry", "मी तीन instalment skip केलेत, तर एकूण १५०० रुपये penalty भरायची."],
  ["mr", "retry", "मी तीन हप्ते मिस केलेत. एकूण १५०० रुपये दंड भरायचा."],
];
test.each(counted)("counted %s charges on %s — %s", (lang, version, text) => {
  expect(passes(lang, text, version)).toBe(true);
  const conflict = text.replace(/Two|दोन|तीन/, word => word === "Two" ? "Three" : word === "दोन" ? "तीन" : "दोन");
  expect(passes(lang, conflict, version)).toBe(false);
  expect(passes(lang, text, version === "first" ? "retry" : "first")).toBe(false);
});

test.each<[Lang, string]>([
  ["en", "That's 500 extra per one."],
  ["hi", "उन तीन किश्तों पे 500-500 लगेगा।"],
  ["mr", "प्रत्येक miss मागे 500."],
  ["mr", "दोन instalment miss केलेत, प्रत्येकी 500. एकूण 1500."],
  ["mr", "दीड हजार का? प्रत्येकला 500."],
])("a rate, a question or a conflicting count stays locked in %s — %s", (lang, text) => {
  expect(passes(lang, text, "retry")).toBe(false);
});

const totals: [Lang, Version, string][] = [
  ["hi", "first", "कुल हजार रुपये। पांच सौ दो बार।"],
  ["hi", "first", "दो बार 500 जोड़ो, 1000 रुपये एक्स्ट्रा आएगा।"],
  ["hi", "first", "लेट वाली दो किश्तों का 1000 रुपये फालतू जाएगा।"],
  ["hi", "retry", "पंद्रह सौ रुपये एक्स्ट्रा लगेंगे लेट फीस के लिए।"],
  ["mr", "first", "बघा, प्रत्येकी ५०० म्हणजे झाले १००० रुपये एक्स्ट्रा."],
  ["mr", "first", "एक हजार रुपये एक्स्ट्रा द्यावे लागतील तुम्हाला."],
  ["mr", "first", "एक हजार रुपये एक्स्ट्रा. ५०० आणि ५००."],
];
test.each(totals)("a checked total in %s on %s — %s", (lang, version, text) => {
  expect(passes(lang, text, version)).toBe(true);
  expect(passes(lang, text, version === "first" ? "retry" : "first")).toBe(false);
});
test.each<[Lang, string]>([
  ["hi", "कुल हजार रुपये। पांच सौ तीन बार।"],
  ["hi", "कुल हजार रुपये। चार सौ दो बार।"],
  ["hi", "तीन बार 500 जोड़ो, 1000 रुपये एक्स्ट्रा आएगा।"],
  ["hi", "दो बार 1000 जोड़ो, 1000 रुपये एक्स्ट्रा आएगा।"],
  ["hi", "दो बार 500 जोड़ो।"],
  ["hi", "लेट वाली तीन किश्तों का 1000 रुपये फालतू जाएगा।"],
  ["mr", "बघा, प्रत्येकी ४०० म्हणजे झाले १००० रुपये एक्स्ट्रा."],
  ["mr", "एक हजार रुपये एक्स्ट्रा. ४०० आणि ६००."],
  ["mr", "एक हजार रुपये एक्स्ट्रा. ५०० आणि ५०० आणि ५००."],
  ["mr", "एक हजार रुपये एक्स्ट्रा. आणखी ५०० आणि ५००."],
])("a wrong rate, missing total or extra charge in %s stays locked — %s", (lang, text) => {
  expect(passes(lang, text, "first")).toBe(false);
});

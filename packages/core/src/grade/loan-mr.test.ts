import { expect, test } from "vitest";
import { grade } from "../grade";
import { loanFixture } from "../server";
import type { CheckStep, Step } from "../types";

function passes(id: "check1" | "check2", original: string, version: "first" | "retry" = "first") {
  const steps: readonly Step[] = loanFixture.steps;
  const check = steps.find((step): step is CheckStep => step.kind === "check" && step.id === id)!;
  return grade({ question: check[version], original, version, lang: "mr", isFollowUp: false }).verdict === "correct";
}

test("the sanctioned loan, fee and remainder each have to be true", () => {
  const say = (loan: number, fee: number, rest: number) =>
    `${loan} मधून ${fee} फी कापून उरलेले ${rest} पाठवतील.`;
  expect(passes("check1", say(80000, 3600, 76400))).toBe(true);
  expect(passes("check1", say(80000, 76400, 3600))).toBe(false);
  expect(passes("check1", say(78000, 3600, 76400))).toBe(false);
  expect(passes("check1", say(80000, 3600, 76400), "retry")).toBe(false);
  expect(passes("check1", "८०००० मंजूर झालं तरी प्रक्रिया फीचे ३६०० जातील.")).toBe(true);
  expect(passes("check1", "७८००० मंजूर झालं तरी प्रक्रिया फीचे ३६०० जातील.")).toBe(false);
});

test("a shortfall reference belongs to the preceding amount", () => {
  expect(passes("check1", "आधी फी म्हणून ३६०० घेतात, तितके कमी पडतील.")).toBe(true);
  expect(passes("check1", "७६४०० मिळतील, तेवढे कमी पडतील.")).toBe(false);
  const arrives = "बँकेने प्रक्रिया फी कापून माझ्या खात्यात ७६४०० येतील";
  expect(passes("check1", `कोर्सची फी यातून भरता नाही येणार. ${arrives}`)).toBe(true);
  for (const text of [`हो, ${arrives}`, `बहुतेक ${arrives}`, `${arrives} का?`, `${arrives}, नाही.`, `${arrives}, फी परत मिळेल.`]) {
    expect(passes("check1", text)).toBe(false);
  }
});

test("the course cost, amount deposited and shortfall stay distinct", () => {
  const course = (need: number) => `कोर्सकरिता ${need} हवे आणि खात्यात ७६४०० येतील.`;
  expect(passes("check1", course(80000))).toBe(true);
  expect(passes("check1", course(76400))).toBe(false);
  const short = (gap: number) => `प्रोसेसिंग फी कापल्यावर आम्हाला ${gap} कमी पडतील.`;
  expect(passes("check1", short(1600), "retry")).toBe(true);
  expect(passes("check1", short(3600), "retry")).toBe(false);
  expect(passes("check1", short(76400))).toBe(false);
  const rest = (who: string) => `खात्यात ७६४०० येतील. बाकीचे पैसे ${who} द्यावे लागतील.`;
  expect(passes("check1", rest("आम्हाला"))).toBe(true);
  expect(passes("check1", rest("भावाला"))).toBe(false);
});

test("a total for several missed payments cannot override a wrong count or rate", () => {
  const total = (each: number, count: number) => `प्रत्येक वेळेस ${each} लागतात, असे ${count} हप्त्यांचे मिळून १५०० होतील.`;
  expect(passes("check2", total(500, 3), "retry")).toBe(true);
  expect(passes("check2", total(600, 3), "retry")).toBe(false);
  expect(passes("check2", total(500, 2), "retry")).toBe(false);
  const missed = (count: string) => `${count} हप्ते चुकले तर १५०० जास्त पडतील.`;
  expect(passes("check2", missed("तीनही"), "retry")).toBe(true);
  expect(passes("check2", missed("दोनही"), "retry")).toBe(false);
  const extra = "नियमित हप्त्यांव्यतिरिक्त मला जास्त १५०० भरावे लागतील.";
  expect(passes("check2", extra, "retry")).toBe(true);
  expect(passes("check2", `बहुतेक ${extra}`, "retry")).toBe(false);
});

test("per-instalment working needs the right rate, count and total", () => {
  const say = (count: number, rate: number, total: number) =>
    `${count} वेळचे ${rate} मिळून ${total} द्यावे लागतील.`;
  expect(passes("check2", say(2, 500, 1000))).toBe(true);
  expect(passes("check2", say(3, 500, 1500), "retry")).toBe(true);
  expect(passes("check2", say(2, 600, 1000))).toBe(false);
  expect(passes("check2", say(4, 250, 1000))).toBe(false);
  expect(passes("check2", say(2, 500, 1500), "retry")).toBe(false);
  expect(passes("check2", "प्रत्येकी १००० धरून एकूण १००० होतील.")).toBe(false);
});

test("inflections keep the count, the rupee value and any uncertainty", () => {
  expect(passes("check2", "दुसराही हप्ता चुकला की दंड होईल एक हजार.")).toBe(true);
  expect(passes("check2", "तिसराही हप्ता चुकला की दंड होईल एक हजार.")).toBe(false);
  expect(passes("check2", "तिन्हींचा मिळून पंधराशेचा फटका बसेल.", "retry")).toBe(true);
  expect(passes("check2", "दोन्हींचा मिळून पंधराशेचा फटका बसेल.", "retry")).toBe(false);
  expect(passes("check2", "दंडाचा आकडा एक हजारावर जाईल.")).toBe(true);
  for (const text of ["कदाचित दंडाचा आकडा एक हजारावर जाईल.", "दंडाचा आकडा एक हजारावर जाईल का?", "वरचे १००० जातील की ५००?"]) {
    expect(passes("check2", text)).toBe(false);
  }
});

test("finishing the course payment requires the borrower's own contribution", () => {
  const cover = (amount: number) => `कोर्सची फी पूर्ण भरायची तर मला स्वतःचे ${amount} रुपये घालावे लागतील.`;
  expect(passes("check1", cover(3600))).toBe(true);
  expect(passes("check1", cover(1600), "retry")).toBe(true);
  expect(passes("check1", cover(3600), "retry")).toBe(false);
  expect(passes("check1", cover(76400))).toBe(false);
  expect(passes("check1", "क्लासची फी पूर्ण भरायची तर मला स्वतःचे ३६०० रुपये घालावे लागणार नाहीत.")).toBe(false);
});

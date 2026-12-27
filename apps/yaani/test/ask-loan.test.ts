import { publicDocs } from "@yaani/core";
import { expect, test } from "vitest";
import { fromLoan, wantedOfLoan } from "@/lib/ask-loan";
import { monthsIn } from "@/lib/spoken-time";
import type { Clock } from "@/lib/ask-schedule";
import type { Sarvam } from "@/lib/sarvam";
import type { SummaryLang } from "@/lib/summary-view";

/** The made-up sample loan. */
const TERMS = publicDocs["udaan-loan-v1"].terms;
const TODAY: Clock = { today: "2026-12-27", start: null };
const STARTED: Clock = { ...TODAY, start: "2026-08-05" };
function ask(question: string, wanted: string, { lang = "en", clock = TODAY, paper = TERMS }: { lang?: SummaryLang; clock?: Clock; paper?: string } = {}) {
  const sarvam = { pick: async () => ({ [wanted]: 0.9 }) } as unknown as Sarvam;
  return fromLoan(sarvam, paper, question, lang, clock);
}
const text = async (...given: Parameters<typeof ask>) => (await ask(...given))?.line?.text;

test("says when the loan ends: in months, and as a date once the first instalment's date is known", async () => {
  expect(await text("When will my loan end?", "ends")).toBe("You pay ₹5,258 every month, 18 times. The last instalment is 17 months after the first. Tell me the date of the first instalment, and I'll tell you the date.");
  expect(await text("When will my loan end?", "ends", { clock: STARTED })).toBe("You pay ₹5,258 every month, 18 times. The last instalment is around 5 January 2028. That is 1 year from now.");
  expect(await text("मेरा लोन कब ख़त्म होगा?", "ends", { lang: "hi", clock: STARTED })).toContain("5 जनवरी 2028");
  expect(await text("माझं कर्ज कधी संपेल?", "ends", { lang: "mr", clock: STARTED })).toContain("5 जानेवारी 2028");
});
test("a bare date is the first instalment, and gives every date without asking a model", async () => {
  const sarvam = { pick: async () => { throw new Error("not needed"); } } as unknown as Sarvam;
  const found = await fromLoan(sarvam, TERMS, "5 August 2026", "en", TODAY);
  expect(found).toMatchObject({ start: "2026-08-05", outcome: "answered" });
  expect(found!.line!.text).toBe("The first instalment: 5 August 2026. The last instalment is around 5 January 2028. That is 1 year from now. By today, 5 instalments have come due: ₹26,290. 13 are left: ₹68,354. This is only if every instalment is paid on time. Late charges are not counted.");
});
test("only a date said to be the first instalment's counts as that", async () => {
  expect((await ask("My first EMI was on 5 August 2026. When does it end?", "ends"))!.start).toBe("2026-08-05");
  const taken = await ask("I took the loan on 5 July 2026. When does it end?", "ends");
  expect(taken!.start).toBeUndefined();
  expect(taken!.line!.text).toContain("Tell me the date of the first instalment");
  // A year alone can't give the month.
  expect((await ask("My first EMI was in 2026. When does it end?", "ends"))!.line!.text).toContain("Tell me the date");
  expect(await text("When does it end?", "ends", { paper: `First EMI date: 05/02/2027\n${TERMS}`, clock: STARTED })).toContain("5 July 2028");
});
test("works out the money: each month, in all, what reaches the bank and what it costs", async () => {
  expect(await text("How much a month?", "emi")).toBe("You pay ₹5,258 every month, 18 times.");
  expect(await text("How much in all?", "total")).toBe("You pay ₹5,258 every month, 18 times. That is ₹94,644 in all.");
  expect(await text("How much will I get in my account?", "gets")).toBe("₹76,400 reaches your bank, not ₹80,000. ₹3,600 is cut first.");
  expect(await text("How much extra do I pay?", "cost")).toBe("You pay back ₹94,644 for the ₹76,400 that reaches you. So the loan costs you ₹18,244. Counting what is cut first, that is about 28.3% a year.");
  expect((await ask("How much extra do I pay?", "cost"))!.quotes).toEqual([TERMS.split("\n")[0], TERMS.split("\n")[1], TERMS.split("\n")[3]]);
  // The paper has to be read for this, because code did not find it.
  expect(await ask("How much reaches me?", "gets", { paper: "Loan amount: 80,000\nEMI: 5,258 for 18 months" })).toBeNull();
  expect(await text("How much extra?", "cost", { paper: "Loan amount: 80,000\nEMI: 5,258 for 18 months" })).toBe("You pay back ₹94,644 for a loan of ₹80,000. That is ₹14,644 more. If a fee is cut before the money reaches you, it costs you more than that.");
});
test("works out what is paid and what is left, after some instalments, on a day and until today", async () => {
  expect(await text("How much will I have paid after 6 months?", "by")).toBe("After 6 instalments, you will have paid ₹31,548. 12 are left: ₹63,096. This is only if every instalment is paid on time. Late charges are not counted.");
  expect(await text("How much is left after 1 year?", "left")).toContain("After 12 instalments, you will have paid ₹63,096. 6 are left: ₹31,548.");
  expect(await text("After 3 years?", "by")).toBe("After 18 instalments, the loan is fully paid: ₹94,644 in all. This is only if every instalment is paid on time. Late charges are not counted.");
  expect(await text("How much is left?", "left", { clock: STARTED })).toContain("By today, 5 instalments have come due: ₹26,290. 13 are left: ₹68,354.");
  expect(await text("How much is left?", "left")).toBe("You pay ₹5,258 every month, 18 times. That is ₹94,644 in all. Tell me the date of the first instalment, and I'll work it out.");
  expect(await text("How much will I have paid by 10 March 2027?", "by", { clock: STARTED })).toContain("By 10 March 2027, 8 instalments will have come due: ₹42,064.");
  expect(await text("Paid by 1 June 2026?", "by", { clock: STARTED })).toContain("No instalment is due by 1 June 2026.");
});
test("warns when the instalment can change", async () => {
  expect(await text("How much in all?", "total", { paper: `${TERMS}\nThe interest rate is floating.` })).toContain("The paper says the interest rate can change");
});
test("reads how many instalments somebody names", () => {
  for (const [question, lang, months] of [
    ["after 6 months", "en", 6], ["after 2 years", "en", 24], ["after 1 year and 6 months", "en", 18], ["after 7 EMIs", "en", 7], ["after the 7th EMI", "en", 7], ["छह महीने बाद", "hi", 6], ["दहा महिन्यांनी", "mr", 10],
    ["when?", "en", null], ["after 6 or 12 months", "en", null], ["after 6 months and 9 months", "en", null], ["my EMI is 5,258", "en", null],
  ] as const) expect(monthsIn(question, lang), question).toBe(months);
});
test("what needs the paper is left to the paper", async () => {
  for (const [question, best] of [["What if I miss 2 EMIs?", "by"], ["If I close it after 6 months, what do I pay?", "by"], ["एक किस्त चूक गई तो?", "left"], ["कर्ज लवकर बंद केलं तर?", "total"], ["Is there insurance?", "other"], ["What is the interest rate?", "interest"]] as const)
    expect(wantedOfLoan({ [best]: 0.9 }, question, /[ऀ-ॿ]/.test(question) ? "hi" : "en"), question).toBeNull();
  for (const [question, lang, best] of [["When will the money come?", "en", "gets"], ["पैसा कब आएगा?", "hi", "gets"], ["What is the processing fee?", "en", "cost"], ["प्रोसेसिंग फ़ीस कितनी है?", "hi", "cost"]] as const) expect(wantedOfLoan({ [best]: 0.9 }, question, lang), question).toBeNull();
  for (const [question, lang, wanted] of [["For how many months do I pay?", "en", "ends"], ["कितने महीने तक किस्त भरनी है?", "hi", "ends"], ["अभी कितनी किस्त बाक़ी है?", "hi", "left"], ["आता किती हप्ते बाकी आहेत?", "mr", "left"], ["How many are left?", "en", "left"]] as const) expect(wantedOfLoan({ left: 0.6 }, question, lang), question).toBe(wanted);
  expect(wantedOfLoan({ emi: 0.35, total: 0.35, other: 0.1 }, "How much do I pay?", "en")).not.toBeNull();
  expect(wantedOfLoan({ emi: 0.35, late: 0.6 }, "How much do I pay?", "en")).toBeNull();
  expect(await ask("How much?", "total", { paper: "A gym. Fees are Rs. 1,500 per month." })).toBeNull();
});

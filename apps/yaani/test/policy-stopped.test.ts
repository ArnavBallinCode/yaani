import { expect, test, vi } from "vitest";
import { answerFrom, askPage } from "@/lib/ask";
import { SAMPLE_PAPER } from "@/lib/compare-text";
import { paidYears, fromStopped } from "@/lib/policy-stopped";
import type { Sarvam } from "@/lib/sarvam";
import type { Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import type { SummaryLang } from "@/lib/summary-view";

/** A made-up policy. */
const PAPER = `Annualised Premium: Rs. 60,000
Premium Paying Frequency: Annual
Premium Paying Term: 10 Years
Policy Term: 20 Years
Payout Period: Last 10 years of policy term
Annual Survival Benefit: Rs. 58,000
Sum Assured on Death: Rs. 6,00,000
If a premium is unpaid after the grace period and the Policy has not acquired a surrender value, it will lapse and the cover will cease. No Benefits would be payable under a lapsed Policy.
The Policy will acquire a Guaranteed Surrender Value upon the payment of the first three years' premiums.
Once your Policy is altered to paid-up status, the Sum Assured on Death will reduce and your Policy will cease to qualify for any future bonuses.
The paid-up Sum Assured will be calculated as the Sum Assured multiplied by the ratio of the Premiums paid to the Premiums payable under the Policy.
Currently, the application for the revival should be made within two years from the due date of the first unpaid Premium.
The revival will be subject to payment of outstanding Premiums with interest and revival charges of Rupees 250.`;
const TODAY = "2026-12-28";
const ask = (question: string, { lang = "en", before = [], paper = PAPER }: { lang?: SummaryLang; before?: readonly string[]; paper?: string } = {}) => fromStopped(paper, question, before, lang, TODAY);
const said = (...given: Parameters<typeof ask>) => {
  const found = ask(...given);
  return found && found !== "paper" ? found.line?.text : found;
};

test("too few payments: nothing comes back, and never the full sum", () => {
  const found = ask("We paid for 2 years from 2019 but from 2021 we didn't pay. Will we get our money back?");
  expect(found).toMatchObject({ outcome: "answered" });
  const text = said("We paid for 2 years from 2019 but from 2021 we didn't pay. Will we get our money back?");
  expect(text).toContain("2 yearly payments, ₹1,20,000 in all");
  expect(text).toContain("asks for 3");
  expect(text).toContain("nothing comes back");
  expect(text).toContain("The life cover has stopped too.");
  expect(text).not.toMatch(/58,000|5,80,000/);
  expect((found as unknown as { quotes: string[] }).quotes.join(" ")).toMatch(/first three years' premiums.*No Benefits would be payable/s);
});
test("understands how people say it, in each language", () => {
  const asked: readonly (readonly [string, SummaryLang])[] = [
    ["we did submit money till 2 year from 2019 but from 2021 we didn't submit it. will it be profitable to us", "en"],
    ["Humne 2 saal paise bhare, phir band kar diya. Kya paisa wapas milega?", "hi"],
    ["Humne 2019 se 2 saal paise bhare, 2021 se nahi bhare. Kitna milega?", "en"],
    ["2019 से 2 साल पैसे भरे, 2021 से नहीं भरे। क्या अब पैसा वापस मिलेगा?", "hi"],
    ["हमने दो साल पैसे भरे, फिर भरना बंद कर दिया। क्या ये फ़ायदेमंद है?", "hi"],
    ["आम्ही 2 वर्षं पैसे भरले, नंतर भरले नाहीत. पैसे परत मिळतील का?", "mr"],
    ["हमने 2019 से दो साल तक पैसे जमा किए लेकिन 2021 से जमा नहीं किए, क्या ये फ़ायदेमंद है", "hi"],
    ["do saal bhara tha uske baad nahi bhar paye, kuch milega kya", "hi"],
    ["We had paid the premium twice. After that we could not pay. Will anything come back?", "en"],
    ["we only gave money for two years, is it of any use now", "en"],
    ["Paid for the first 2 years, unable to pay after that. What do I get?", "en"],
    ["We made 2 payments and then stopped. What do we get?", "en"],
  ];
  for (const [question, lang] of asked) expect(said(question, { lang }), question).toMatch(/₹1,20,000/);
});
test("enough payments: a smaller policy, worked out by the paper's own ratio", () => {
  const text = said("We paid for 4 years and then stopped. How much will we get?");
  // 4 of 10 payments: 58,000 x 4 / 10.
  expect(text).toContain("₹23,200 a year for 10 years, ₹2,32,000 in all");
  expect(text).toContain("instead of ₹58,000");
  const once = said("We paid for 4 years and then stopped. How much will we get?", { paper: SAMPLE_PAPER });
  expect(once).toContain("still has some value");
  expect(once).not.toContain("5,40,000");
});
test("asks for the number of payments when it isn't clear, and understands the reply", () => {
  const first = "We stopped paying in 2021. Will we get money back?";
  for (const question of [first, "5 saal se nahi bhare, paisa milega?", "We haven't paid for 5 years. Do we get anything back?", "My policy has lapsed. Do I get anything?", "2 saal ke baad paise dena band kar diya, ab kitna milega", "We paid from 2019 to 2021 and then stopped. How much do we get?"]) {
    expect(ask(question), question).toMatchObject({ outcome: "clarify", quotes: [] });
  }
  const { choices } = ask(first) as { choices: readonly [string, string] };
  expect(said(choices[0])).toContain("nothing comes back");
  expect(said(choices[1])).toContain("exact number");
  // What was tapped still counts for the next question.
  expect(said("Is it profitable?", { before: [first, choices[0]] })).toContain("nothing comes back");
  expect(said("Is it profitable?", { before: [first, choices[1]] })).toContain("exact number");
  for (const reply of ["2", "2 years", "only 2 times", "two years"]) expect(said(reply, { before: [first] }), reply).toContain("₹1,20,000");
});
test("remembers that payments stopped when the next question comes", () => {
  const before = ["We paid for 2 years, then stopped. What happens?"];
  expect(said("Is it profitable for us?", { before })).toContain("nothing comes back");
  expect(said("What does the family get if he dies?", { before })).toContain("The life cover has stopped too.");
  expect(ask("What is the policy term?", { before })).toBeNull();
});
test("says what it takes to start again, and whether the time is over", () => {
  const text = said("We stopped paying in 2021. What is the penalty to start it again?");
  expect(text).toContain("within 2 years of the first missed payment");
  expect(text).toContain("That was up to 2023, so by this paper the time is over.");
  expect(text).toContain("every missed payment of ₹60,000, with interest, and ₹250");
  expect(said("Policy dobara chalu karne ke liye kitna dena padega?", { lang: "hi" })).toContain("₹250");
  expect(said("We stopped paying in 2025. Can we restart?")).not.toContain("over");
  expect(ask("Can we restart?", { paper: SAMPLE_PAPER })).toBe("paper");
});
test("leaves everything else alone", () => {
  for (const question of ["How much do I get back?", "If I stop after 5 years, how much do I get?", "When does the money start?", "If I didn't pay, what happens to the money?", "क्या मैं 5 साल बाद भरना बंद कर सकता हूँ? कितना मिलेगा", "अगर पैसे भरना बंद कर दें तो क्या मिलेगा?", "I haven't paid yet. How much will I get?", "The company has not paid. Do I get money back?", "कंपनी ने पैसे नहीं दिए, कब मिलेगा?"]) expect(ask(question), question).toBeNull();
  expect(ask("We stopped paying. What is the phone number?")).toBe("paper");
  expect(ask("We paid 2 EMIs and then stopped. Do we get anything back?", { paper: "Loan amount: Rs. 60,000" })).toBeNull();
});
test("without a rule in the paper it says so, and shows no full sum", () => {
  const bare = PAPER.split("\n").slice(0, 7).join("\n");
  expect(ask("We paid 2 years and then stopped. How much do we get?", { paper: bare })).toMatchObject({ outcome: "not_found", quotes: [] });
  expect(said("We paid 2 years and then stopped. How much do we get?", { paper: bare })).not.toMatch(/58,000/);
});
test("the usual sums say that they need every payment", async () => {
  const sarvam = { pick: async () => ({ gets: 0.9 }) } as unknown as Sarvam;
  for (const [lang, words] of [["en", "If every payment is made: You get ₹58,000"], ["hi", "अगर सारे पैसे समय पर भरे जाएँ"], ["mr", "सगळे हप्ते वेळेवर भरले तर"]] as const) {
    expect((await answerFrom(sarvam, PAPER, "How much do I get?", "How much do I get?", lang, 0)).line!.text).toContain(words);
  }
});
test("counts only the years that were paid", () => {
  for (const [words, years] of [["paid 2 years, missed 5 years", 2], ["5 saal se nahi bhare", null], ["we paid 2 years ago", null], ["12 saal bharna tha, 2 saal bhara", 2], ["तीन साल भरे", 3]] as const) expect(paidYears(words, "hi"), words).toBe(years);
});

const never = async () => { throw new Error("no model is needed"); };
test("the question box and Compare both use it, without a model", async () => {
  const sarvam = { chat: vi.fn(never), pick: vi.fn(never), score: vi.fn(never) } as unknown as Sarvam;
  const deps = { db: memoryStore(), sarvam, now: () => Date.parse("2026-12-28T10:00:00Z") } as unknown as Deps;
  const earlier = [{ question: "We paid for 2 years, then stopped. What happens?", quotes: [] }];
  expect((await askPage(deps, { text: PAPER, question: "Will we get money back?", lang: "en", earlier })).line!.text).toContain("₹1,20,000");
  // Compare sends what was first written, so a short reply makes sense there too.
  const first = "हमने 2021 से पैसे नहीं भरे। क्या पैसा वापस मिलेगा?";
  expect((await askPage(deps, { text: PAPER, question: "दो बार", lang: "hi", told: first })).line!.text).toContain("₹1,20,000");
  await expect(askPage(deps, { text: PAPER, question: "2", lang: "hi", told: 5 })).rejects.toMatchObject({ code: "bad_request" });
  const told = "We paid for 2 years from 2019. We stopped in 2021 and did not pay after that. Will we get our money back?";
  const found = await answerFrom(sarvam, PAPER, "Will I get my money back?", "Will we get our money back?", "en", deps.now(), told);
  expect(found.line!.text).toContain("₹1,20,000");
  expect(found.question).toBe("Will we get our money back?");
});

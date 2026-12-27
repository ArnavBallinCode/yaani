import { expect, test } from "vitest";
import { fromSchedule, wantedFrom, type Clock } from "@/lib/ask-schedule";
import { SAMPLE_PAPER } from "@/lib/compare-text";
import { yearsIn } from "@/lib/spoken-time";
import type { Sarvam } from "@/lib/sarvam";
import type { SummaryLang } from "@/lib/summary-view";

/** A made-up policy. */
const PAPER = `Sum Assured on Death ₹ 500,000.00
Annual Survival Benefit ₹ 48,250.50
Annualised Premium ₹ 50,000.00
Policy Term 24 Years
Premium Paying Term 12 Years
Payout Period Last 12 years of policy term
Premium Paying Frequency Annual
Survival Benefits are payable at the end of the policy year.
The Policy will acquire a Guaranteed Surrender Value after the first three years' premiums are paid.
Guaranteed Surrender Value (% of total premiums paid)
3 25%
4 40%
5 40%`;
const TODAY = { today: "2026-12-27", start: null };
function ask(question: string, wanted: string, { lang = "en", clock = TODAY, paper = PAPER }: { lang?: SummaryLang; clock?: Clock; paper?: string } = {}) {
  const sarvam = { pick: async () => ({ [wanted]: 0.9 }) } as unknown as Sarvam;
  return fromSchedule(sarvam, paper, question, lang, clock);
}
const text = async (...given: Parameters<typeof ask>) => (await ask(...given))?.line?.text;

test("says when money starts: in years, and as a date once the start is known", async () => {
  const asked = "हाँ, क्या मेरे को डेट बता सकते हो कि कौन से दिन में मेरे को पैसा मिलना शुरू हो जाएगा?";
  const found = await ask(asked, "start", { lang: "hi" });
  expect(found).toMatchObject({ outcome: "answered", quotes: ["Policy Term 24 Years", "Payout Period Last 12 years of policy term", "Survival Benefits are payable at the end of the policy year.", "Annual Survival Benefit ₹ 48,250.50"] });
  expect(found!.line!.text).toContain("13 साल बाद");
  expect(found!.line!.text).toContain("किस तारीख़ को शुरू हुई थी");
  // They said the date before, so the page sent it along.
  expect(await text(asked, "start", { lang: "hi", clock: { ...TODAY, start: "2015-03-28" } })).toContain("28 मार्च 2028 के आस-पास मिलेगा। यानी अब से 1 साल 3 महीने बाद।");
  expect(await text("When will I get money? It started on 28 March 2015", "start")).toMatch(/^Your first money comes around 28 March 2028\. That is 1 year and 3 months from now\./);
  expect(await text("पैसे कधी मिळतील? 28 मार्च 2015 ला सुरू झाली", "start", { lang: "mr" })).toContain("28 मार्च 2028 च्या आसपास");
});
test("a bare date is the day it started, and gives every date without asking a model", async () => {
  const sarvam = { pick: async () => { throw new Error("not needed"); } } as unknown as Sarvam;
  const found = await fromSchedule(sarvam, PAPER, "28 March 2015", "en", TODAY);
  expect(found!.start).toBe("2015-03-28");
  expect(found!.line!.text).toBe("The policy started: 28 March 2015. The last payment was around 28 March 2026. Your first money comes around 28 March 2028. That is 1 year and 3 months from now. After that it comes every year: ₹48,250.50 a year, 12 times in all. This is only if every premium is paid and the insured person is living. The policy lasts 24 years. It ends around 28 March 2039.");
  // Money that has begun to come: the next one matters more.
  expect(await text("2010-06-01", "began")).toContain("Your first money was due around 1 June 2023. The next is due around 1 June 2027.");
});
test("the paper's own date wins, and a date it doesn't give is never made up", async () => {
  expect(await text("When do I get money? It began 1 January 2020", "start", { paper: `Policy Commencement Date 28/03/2015\n${PAPER}` })).toContain("28 March 2028");
  expect(await text("When do I get money?", "start", { paper: PAPER.replace(/Survival Benefits are.*\n/, "") })).toContain("in year 13 of the policy. The paper doesn't say on which day.");
  expect(await ask("When do I get money?", "start", { paper: PAPER.replace("Policy Term 24 Years\n", "") })).toBeNull();
});
test("works out payments, time and money for any number of years", async () => {
  expect(await text("How much will I have paid after 5 years?", "by")).toContain("After 5 years, you will have paid ₹2,50,000. Nothing will have come back by then.");
  expect(await text("How much do I get after 15 years?", "gets")).toContain("you will have paid ₹6,00,000. By then, ₹1,44,751.50 will have come back.");
  expect(await text("How much have I paid so far?", "by", { clock: { ...TODAY, start: "2024-03-28" } })).toContain("the payments come to ₹1,50,000");
  expect(await text("How much is that per month?", "month")).toContain("₹50,000 a year is about ₹4,167 a month.");
  expect(await text("Until when do I pay?", "until")).toContain("The last payment is 11 years after the policy starts.");
  expect(await text("When do I get it all back?", "recover")).toContain("you never get back all that you pay. You pay ₹6,00,000, and ₹5,79,006 comes back by the end.");
  expect(await text("What interest do I get?", "growth")).toContain("your money does not grow");
  expect(await text("How much have I paid so far?", "pays")).toContain("Tell me the date the policy started, and I'll work it out.");
});
test("says what leaving early costs, with the line of the paper", async () => {
  const found = await ask("If I stop after 5 years, how much do I get?", "leave");
  expect(found!.line!.text).toBe("If you leave after 5 years, you will have paid ₹2,50,000. At least 40% of it comes back: ₹1,00,000. You could lose ₹1,50,000. Bonuses are not counted. Ask the company for the exact amount before you leave.");
  expect(found!.quotes).toContain("5 40%");
  const early = await ask("If I stop after 1 year?", "leave");
  expect(early!.line!.text).toContain("nothing comes back");
  expect(early!.quotes[0]).toContain("first three years' premiums");
  expect(await text("What if I leave early?", "leave")).toContain("If you leave before 3 yearly payments, nothing comes back. If you leave after 3 years");
  // The table stops at five years, so the paper has to be read, or the company asked.
  expect(await ask("If I stop after 8 years?", "leave")).toBeNull();
});
test("reads the number of years that somebody names", () => {
  for (const [question, lang, years] of [["after 5 years", "en", 5], ["पाँच साल बाद", "hi", 5], ["7th year", "en", 7], ["दहा वर्षांनी", "mr", 10], ["when?", "en", null], ["after 5 or 10 years", "en", null], ["डेढ़ साल बाद", "hi", null]] as const) expect(yearsIn(question, lang), question).toBe(years);
});
test("code corrects what the words themselves settle", () => {
  for (const [odds, question, lang, wanted] of [
    [{ start: 0.47, by: 0.3 }, "कितने साल बाद पैसा मिलेगा?", "hi", "start"],
    [{ gets: 0.39, start: 0.38 }, "which year money will come", "en", "start"],
    [{ gets: 0.8 }, "20 saal me total kitna mil jayega", "hi", "by"],
    [{ recover: 0.6 }, "How long does a claim take to be paid?", "en", null],
    [{ pays: 0.6 }, "10 वर्षांत किती पैसे भरले जातील?", "mr", "by"],
    [{ pays: 0.4, gets: 0.4 }, "किती भरायचं आणि किती मिळेल?", "mr", "both"],
    [{ by: 0.7 }, "how many years do i pay and how much do i get back", "en", "both"],
    [{ by: 0.76, death: 0.2 }, "if i die after 5 years how much money comes", "en", "death"],
    [{ gets: 0.6, growth: 0.3 }, "what is the return per year", "en", "growth"],
    [{ start: 0.7 }, "मला विमा कधीपासून मिळेल?", "mr", null],
    [{ start: 0.7 }, "When do I get the bonus?", "en", null],
    [{ start: 0.4, other: 0.5 }, "When will somebody call me?", "en", null],
    [{ extra: 0.9 }, "Is it taxed?", "en", null],
    [{}, "?", "en", null],
  ] as const) expect(wantedFrom(odds, question, lang), question).toBe(wanted);
});
test("every answer can be read aloud in every language", async () => {
  for (const lang of ["en", "hi", "mr"] as const) for (const start of [null, "2015-03-28", "2015-03", "2015"])
    for (const [question, wanted] of [["?", "start"], ["?", "until"], ["?", "ends"], ["?", "recover"], ["?", "growth"], ["?", "month"], ["?", "leave"], ["after 15 years", "by"], ["5 years", "leave"], ...(start ? [["?", "began"]] : [])] as [string, string][]) {
      const said = (await ask(question, wanted, { lang, clock: { ...TODAY, start } }))?.line;
      expect(said, `${lang} ${wanted}`).toBeTruthy();
      expect(said!.text.length, `${lang} ${wanted}`).toBeLessThanOrEqual(600);
      expect(said!.text).not.toMatch(/undefined|null|NaN|  /);
    }
});

test("asks what cashing out means before naming a payout date, with two speakable choices", async () => {
  for (const [lang, question] of [
    ["hi", "मैं अपनी मैच्योरिटी को कब तोड़ सकता हूँ?"],
    ["hi", "Meri policy kab tod sakte hain?"],
    ["mr", "मला पॉलिसी कधी मोडता येईल?"],
    ["en", "When can I take my money out?"],
  ] as const) {
    const clock = { ...TODAY, start: "2019" };
    const reply = await ask(question, "start", { lang, clock });
    expect(reply).toMatchObject({ outcome: "clarify", quotes: [] });
    expect(reply!.line!.text).not.toMatch(/\d/);
    expect(reply!.choices).toHaveLength(2);
    const [scheduled, early] = reply!.choices!;
    // The classifier is wrong on both replies. A deliberate choice must decide.
    const first = await ask(scheduled, "leave", { lang, clock });
    expect(first!.line!.text).toContain("2032");
    expect(first!.quotes).toContain("Payout Period Last 12 years of policy term");
    const exit = await ask(early, "start", { lang, clock });
    expect(exit!.quotes).toEqual([PAPER.split("\n")[8]]);
    expect(exit!.line!.text).toContain("3");
    expect(exit!.line!.text).not.toContain("2032");
  }
});

test("a close vote cannot turn early surrender into the first scheduled payment", async () => {
  const unsure = { pick: async () => ({ gets: 0.44, leave: 0.41, other: 0.15 }) } as unknown as Sarvam;
  for (const [lang, question] of [
    ["en", "When can I cash out early?"], ["hi", "पॉलिसी बीच में कब बंद कर सकता हूँ?"], ["mr", "मी पॉलिसी मध्येच कधी बंद करू शकतो?"],
  ] as const) {
    const reply = await fromSchedule(unsure, PAPER, question, lang, TODAY);
    expect(reply?.quotes).toEqual([PAPER.split("\n")[8]]);
    expect(reply?.line?.text).not.toMatch(/₹|13/);
    const short = PAPER.split("\n").slice(0, 8).join("\n");
    const missing = await fromSchedule(unsure, short, question, lang, TODAY);
    expect(missing).toMatchObject({ outcome: "not_found", quotes: [] });
    expect(missing?.line?.text).toBeTruthy();
  }
});

test("ambiguous payment timing never substitutes for surrender conditions", async () => {
  const unsure = { pick: async () => ({ gets: 0.44, leave: 0.41, other: 0.15 }) } as unknown as Sarvam;
  expect((await fromSchedule(unsure, PAPER, "When can I get it?", "en", TODAY))?.outcome).toBe("clarify");
  const timing = "When can I surrender the policy?";
  const short = PAPER.split("\n").slice(0, 9).join("\n");
  const answer = await ask(timing, "start", { paper: short });
  expect(answer?.quotes).toEqual([short.split("\n")[8]]);
  for (const paper of [
    short.replace("will acquire", "will not acquire"),
    short.replace("are paid.", "are paid, but only for single premium policies."),
    short + "\nThe policy acquires surrender value after the first two years' premiums are paid.",
    short.replace("a Guaranteed Surrender Value", "a bonus") + "\nSurrender value is listed separately.",
  ]) expect(await ask(timing, "start", { paper })).toMatchObject({ outcome: "not_found", quotes: [] });
  expect(await text("How much is the surrender value after 5 years?", "gets")).toContain("₹1,00,000");
  expect(await ask("When can I make a partial withdrawal?", "start")).toBeNull();
  expect(await ask("When can I cancel during the free look period?", "start")).toBeNull();
});

test("keeps ordinary payouts, break-even dates and other terms separate", async () => {
  expect((await ask("When do I break even?", "recover"))?.line?.title).toBe("When your money is back");
  expect((await ask("पहली बार पैसा कब मिलेगा?", "gets", { lang: "hi" }))?.line?.text).toContain("13 साल");
  expect((await ask("मी पहिल्यांदा पैसे कधी मिळवेन?", "start", { lang: "mr" }))?.quotes).toContain("Policy Term 24 Years");
  expect(await ask("Can I get a loan without surrendering the policy?", "start")).toBeNull();
  expect(await ask("When can I withdraw?", "start", { paper: "My bank account." })).toBeNull();
  expect((await ask("2019", "leave"))?.start).toBe("2019");
});

test("a surrender example can be shown without promising it is the earliest date", async () => {
  const result = await ask("When can I surrender this policy?", "start", { paper: SAMPLE_PAPER });
  expect(result?.outcome).toBe("line_only");
  expect(result?.quotes).toEqual(["Surrender. A policy surrendered in the third year pays 35% of the total premiums paid."]);
  expect(result?.line?.text).not.toMatch(/\d|₹/);
});

test("protects a clear choice even with the classifier unavailable", async () => {
  const off = { pick: async () => { throw new Error("unexpected model call"); } } as unknown as Sarvam;
  const reply = await fromSchedule(off, PAPER, "पॉलिसी कब तोड़ूँ?", "hi", TODAY);
  for (const choice of reply!.choices!) {
    const result = await fromSchedule(off, PAPER, choice, "hi", TODAY);
    expect(result?.outcome).toBe("answered");
    expect(result?.quotes.length).toBeGreaterThan(0);
    expect(result?.line?.signature).toBeTruthy();
  }
  expect((await ask("Can I surrender my policy?", "start"))?.quotes).toEqual([PAPER.split("\n")[8]]);
  expect((await ask("When can I surrender?", "gets", { paper: PAPER.replace("three years'", "25 years'") }))?.outcome).toBe("not_found");
  expect((await ask("Is that the first payout or the early surrender date?", "start"))?.outcome).toBe("clarify");
});

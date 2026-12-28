import { expect, test } from "vitest";
import { fromSchedule } from "@/lib/ask-schedule";
import { SAMPLE_PAPER } from "@/lib/compare-text";
import { bonusLines, bonusOf, bonusRateIn, bonusRateTold, sayBonus, withBonus } from "@/lib/policy-bonus";
import { growth, policyPlan } from "@/lib/policy-plan";
import type { Sarvam } from "@/lib/sarvam";
import type { SummaryLang } from "@/lib/summary-view";

/** A made-up policy. Its yearly benefit is not a part of the sum that the bonus is worked out on. */
const ROWS = `Sum Assured on Maturity ₹ 400,000.00
Annual Survival Benefit ₹ 48,250.50
Annualised Premium ₹ 50,000.00
Policy Term 24 Years
Premium Paying Term 12 Years
Payout Period Last 12 years of policy term
Premium Paying Frequency Annual`;
const RULE = "The simple reversionary bonus rate is expressed as a percentage of the Sum Assured on Maturity as declared from time to time.";
const NOT_SURE = "No guarantee shall be applicable to the declaration of future rates of reversionary bonus.";
const PAPER = `${ROWS}\n${RULE} ${NOT_SURE}`;

test("finds what the bonus is worked out on, in the paper's own words", () => {
  expect(bonusOf(PAPER)).toEqual({ base: 4_00_000_00, plan: policyPlan(PAPER), rate: null, isUnsure: true, quotes: [RULE, "Sum Assured on Maturity ₹ 400,000.00", NOT_SURE] });
  expect(bonusOf(PAPER)!.plan!.term).toBe(24);
  // A scan breaks the lines and misreads a letter.
  const scanned = `${ROWS}\nThe simple reversionary bonus rate is expressed as a\npercentige of the Sum Assured on Maturity as declared from time\nto time.`;
  expect(bonusOf(scanned)).toMatchObject({ base: 4_00_000_00, rate: null, isUnsure: false });
});
test("says nothing where the policy has no bonus", () => {
  for (const paper of [ROWS, `${ROWS}\nThis is a non-participating plan. No bonus is payable.`, `${ROWS}\nThe customer gets a bonus smartwatch.`]) expect(bonusOf(paper)).toBeNull();
  // Leaving early ends the bonus, and that is not the same as never having one.
  expect(bonusOf(`${PAPER}\nA paid-up policy will not accrue any future bonuses.`)).not.toBeNull();
});
test("does not add up what the paper leaves open", () => {
  const compound = PAPER.replace("simple reversionary bonus", "compound reversionary bonus");
  const unnamed = `${ROWS}\nA reversionary bonus may be declared every year.`;
  const twice = `${PAPER}\nSum Assured on Maturity ₹ 500,000.00`;
  for (const paper of [compound, unnamed, twice, PAPER.replace("Policy Term 24 Years\n", "")]) expect(bonusOf(paper)).toMatchObject({ base: null });
});
test("takes a rate from the paper only if it is the bonus rate, and there is one", () => {
  const rate = (words: string) => bonusOf(`${PAPER}\n${words}`)?.rate;
  expect(rate("The bonus declared for this plan is 4.5% per annum.")).toBe(4.5);
  expect(rate("Bonus Rate: 3.75%")).toBe(3.75);
  expect(rate("The interest rate on loans is 10.5% p.a.")).toBeNull();
  expect(rate("Surrender value is 30% of the bonuses already attached.")).toBeNull();
  expect(rate("The bonus shown assumes a return of 4% per annum.")).toBeNull();
  expect(rate("The bonus was 5% per annum in 2019. The bonus was 4.5% per annum in 2020.")).toBeNull();
});
test("hears the rate that somebody was told", () => {
  for (const [words, lang, rate] of [
    ["They said the bonus is 4.5% a year", "en", 4.5], ["4.5 percent", "en", 4.5], ["4.5%", "hi", 4.5],
    ["साढ़े चार प्रतिशत बोनस मिलेगा", "hi", 4.5], ["हर साल 4.5% बोनस मिले, तो कुल कितना मिलेगा?", "hi", 4.5], ["With a bonus of 4.5%, what return do I get?", "en", 4.5], ["4.5% बोनस मिले तो कितना ब्याज हुआ?", "hi", 4.5], ["दरवर्षी 4.5% बोनस मिळाला, तर एकूण किती मिळेल?", "mr", 4.5],
    // Not a yearly bonus rate, or not one rate.
    ["Is 7% interest better in an FD?", "en", null], ["bonus is 4% or 5%", "en", null], ["100% bonus", "en", null], ["How much bonus?", "en", null], ["You get 7% interest. The bonus is extra.", "en", null], ["You get 7% interest and a bonus", "en", null], ["a bonus of 7% interest", "en", null],
  ] as const) expect([words, bonusRateIn(words, lang)]).toEqual([words, rate]);
});
test("adds the bonus up in code: the same part of the sum every year", () => {
  // 4,00,000 × 4.5% × 24 = 4,32,000, beside 48,250.50 × 12 = 5,79,006.
  expect(withBonus(bonusOf(PAPER)!, 4.5)).toEqual({ bonus: 4_32_000_00, total: 10_11_006_00, grows: growth(policyPlan(PAPER)!, 4_32_000_00) });
  expect(withBonus({ ...bonusOf(PAPER)!, base: null }, 4.5)).toBeNull();
});
test("keeps what is fixed apart from what is not, in each language", () => {
  const say = (paper: string, rate: number | null, lang: SummaryLang = "en") => sayBonus(bonusOf(paper)!, rate, lang);
  expect(say(PAPER, null)).toBe("This policy can also add a bonus, on top of the fixed money. The paper doesn't say how much it will be. It is a percentage of ₹4,00,000, added every year for 24 years. Tell me the yearly bonus rate the company gives, and I'll add it up.");
  expect(say(PAPER, 4.5)).toBe("If the bonus is 4.5% every year for 24 years, it comes to about ₹4,32,000. Then about ₹10,11,006 comes back in all. Only ₹5,79,006 of that is fixed. If the bonus comes at the end, your money grows by about 3.5% a year. The paper says the bonus rate is not guaranteed.");
  expect(say(PAPER.replace(NOT_SURE, ""), 4.5)).toMatch(/Ask the company if this rate is guaranteed\.$/);
  // With nothing to work on, a rate gives no amount.
  expect(say(`${ROWS}\nA reversionary bonus may be declared every year.`, 4.5)).toBe("This policy can also add a bonus, on top of the fixed money. The paper doesn't say how much it will be. Ask the company for the bonus amount in writing.");
  for (const lang of ["hi", "mr"] as const) for (const figure of ["4.5%", "₹4,32,000", "₹10,11,006", "₹5,79,006", " 3.5% "]) expect(say(PAPER, 4.5, lang)).toContain(figure);
});

const ask = (question: string, odds: Record<string, number>, paper = PAPER, lang: SummaryLang = "en") => {
  const picked: string[] = [];
  const sarvam = { pick: async () => { picked.push(question); return odds; } } as unknown as Sarvam;
  return fromSchedule(sarvam, paper, question, lang, { today: "2026-12-27", start: null }).then((found) => ({ found, picked }));
};
test("a question with a rate is answered by code alone", async () => {
  const { found, picked } = await ask("If the bonus is 4.5% a year, how much do I get in all?", {});
  expect(found).toMatchObject({ outcome: "answered", line: { title: "The bonus", text: expect.stringContaining("₹10,11,006") } });
  expect(found!.quotes).toContain(RULE);
  expect(found!.quotes).toContain("Annual Survival Benefit ₹ 48,250.50");
  expect(picked).toEqual([]);
});
test("how much bonus is answered, and when it comes is left to the paper", async () => {
  expect((await ask("How much bonus will I get?", { bonus: 0.9 })).found!.line!.text).toMatch(/^This policy can also add a bonus/);
  expect((await ask("When do I get the bonus?", { bonus: 0.9 })).found).toBeNull();
  expect((await ask("How much bonus will I get?", { bonus: 0.9 }, ROWS)).found).toBeNull();
});
test("whoever asks what comes back hears about the bonus too", async () => {
  const text = async (paper: string) => (await ask("How much will I get back?", { gets: 0.9 }, paper)).found!.line!.text;
  expect(await text(PAPER)).toMatch(/Bonuses are not counted\. Tell me the yearly bonus rate the company gives, and I'll add it up\.$/);
  expect(await text(ROWS)).toMatch(/Bonuses are not counted\.$/);
});
test("whoever asks how much the money grows can add the bonus to that", async () => {
  const text = async (question: string) => (await ask(question, { growth: 0.9 }, SAMPLE_PAPER)).found!.line!.text;
  expect(await text("What interest do I get?")).toMatch(/^Without bonuses, your money grows by about 0\.7% a year\. .* Tell me the yearly bonus rate the company gives, and I'll add it up\.$/);
  expect(await text("If the bonus is 4.5% a year, what return do I get?")).toContain("your money grows by about 5.7% a year");
});
test("a percentage about something else in what they were told is not the bonus", () => {
  expect(bonusRateTold("You get 7% interest. Bonus is 4.5%.", "en")).toBe(4.5);
  expect(bonusRateTold("4.5%", "en")).toBeNull();
});
test("our made-up sample shows it", () => {
  expect(sayBonus(bonusOf(SAMPLE_PAPER)!, 4.5, "en")).toBe("If the bonus is 4.5% every year for 15 years, it comes to about ₹3,64,500. Then about ₹9,04,500 comes back in all. Only ₹5,40,000 of that is fixed. If the bonus comes at the end, your money grows by about 5.7% a year. The paper says the bonus rate is not guaranteed.");
});
test("shows every line that the answer comes from: with a rate, also what is paid, what is fixed and when", () => {
  const bonus = bonusOf(PAPER)!;
  expect(bonusLines(bonus, null)).toEqual(bonus.quotes);
  expect(bonusLines(bonus, 4.5)).toEqual([...bonus.quotes, "Annual Survival Benefit ₹ 48,250.50", "Payout Period Last 12 years of policy term", "Annualised Premium ₹ 50,000.00", "Premium Paying Term 12 Years", "Policy Term 24 Years"]);
});
test("says nothing about growth where even the bonus doesn't bring all the money back", () => {
  const text = sayBonus(bonusOf(PAPER)!, 0.1, "en");
  expect(text).toContain("it comes to about ₹9,600.");
  expect(text).not.toMatch(/grows/);
});
test("a long paper without any stops is still read quickly", () => {
  const began = Date.now();
  for (const word of ["bonus ", "no bonus percent of ", "not guarantee ", "declared simple "]) bonusOf(`${ROWS}\n${word.repeat(6_000)}`);
  expect(Date.now() - began).toBeLessThan(1_000);
});

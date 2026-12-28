import { expect, test } from "vitest";
import { growth, leaveAfter, leavingRules, policyPlan, recoveredAfter, standing } from "@/lib/policy-plan";

/** A made-up policy that pays back every year. */
const YEARLY = `Annual Survival Benefit ₹ 48,250.50
Annualised Premium ₹ 50,000.00
Policy Term 24 Years
Premium Paying Term 12 Years
Payout Period Last 12 years of policy term
Premium Paying Frequency Annual
Money back. This plan pays a Survival Benefit in each of these years, payable at
the end of the policy year. The insured person must be living.`;
/** Another that pays once, at the end. */
const ONCE = `Annualised Premium: Rs. 50,000
Premium Paying Term: 10 years
Premium Paying Frequency: Annual
Guaranteed Maturity Amount: Rs. 5,40,000
Maturity. The policy matures at the end of 15 years.`;
const LEAVING = `A surrender value is payable once these are paid:
• The first three years' premiums
Guaranteed Surrender Value (% of total premiums paid)
Completed year Joined up to age 45 Joined after age 45
1 0% 0%
2 20% 20%
3 25% 25%
4 40% 40%
5 40% 35%
6 40% 40%
Surrender value of bonuses (%)
2 3%
3 4%`;

test("money that is paid at the end of the year comes a year after the payments stop", () => {
  const plan = policyPlan(YEARLY)!;
  expect(plan).toMatchObject({ term: 24, first: 13, isExact: true, start: null });
  expect(plan.quotes).toEqual(["Policy Term 24 Years", "Payout Period Last 12 years of policy term", "This plan pays a Survival Benefit in each of these years, payable at the end of the policy year."]);
  // At the start of the year, it is a year sooner. If the paper does not say, or says both, only the year is known.
  expect(policyPlan(YEARLY.replace("the end of", "the beginning of"))).toMatchObject({ first: 12, isExact: true });
  expect(policyPlan(YEARLY.replace(/Money back\. [^]*/, ""))).toMatchObject({ first: 13, isExact: false });
  expect(policyPlan(`${YEARLY}\nSurvival Benefits are payable at the start of the policy year.`)).toMatchObject({ first: 13, isExact: false });
  // The end of a year in a line about something else settles nothing.
  expect(policyPlan(YEARLY.replace("This plan pays a Survival Benefit in each of these years", "Bonus is declared"))).toMatchObject({ isExact: false });
});
test("one payment at the end comes when the policy does", () => {
  expect(policyPlan(ONCE)).toMatchObject({ term: 15, first: 15, isExact: true, quotes: ["The policy matures at the end of 15 years.", "Guaranteed Maturity Amount: Rs. 5,40,000"] });
});
test("reads the day that it started, and drops one that the paper contradicts", () => {
  for (const label of ["Policy Commencement Date", "Date of Commencement of Policy:", "Risk Commencement Date |", "Date of Risk Commencement"]) expect(policyPlan(`${label} 28/03/2015\n${YEARLY}`)?.start, label).toBe("2015-03-28");
  expect(policyPlan(`Policy Commencement Date 28/03/2015\nMaturity Date 28/03/2039\n${YEARLY}`)?.start).toBe("2015-03-28");
  expect(policyPlan(`Policy Commencement Date 28/03/2015\nMaturity Date 27/03/2039\n${YEARLY}`)?.start).toBe("2015-03-28");
  for (const unclear of ["Policy Commencement Date 28/03/2015\nMaturity Date 28/03/2035", "Policy Commencement Date 28/03/2015\nRisk Commencement Date 02/05/2015", "Date of Risk Commencement - means the date as stated in the schedule", "Date of Birth 28/03/1970"])
    expect(policyPlan(`${unclear}\n${YEARLY}`)?.start, unclear).toBeNull();
});
test("says nothing about time if a row is missing or cannot be right", () => {
  for (const [from, to] of [["Policy Term 24 Years\n", ""], ["Policy Term 24 Years", "Policy Term 24 Years\nPolicy Term 20 Years"], ["Policy Term 24 Years", "Policy Term 10 Years"], ["Last 12 years of policy term", "10 years"], ["Premium Paying Term 12 Years\n", ""]] as const)
    expect(policyPlan(YEARLY.replace(from, to)), to || from).toBeNull();
  // Twelve years of paying and twelve of getting can only fit in twenty-four one after the other.
  expect(policyPlan(YEARLY.replace("Last 12 years of policy term", "12 years"))?.first).toBe(13);
});
test("knows where somebody stands after any number of years", () => {
  const plan = policyPlan(YEARLY)!;
  const at = (years: number) => { const { paid, got } = standing(plan, years); return [paid / 100, got / 100]; };
  expect(at(1)).toEqual([50_000, 0]);
  expect(at(5)).toEqual([2_50_000, 0]);
  expect(at(12)).toEqual([6_00_000, 0]);
  expect(at(13)).toEqual([6_00_000, 48_250.5]);
  expect(at(15)).toEqual([6_00_000, 1_44_751.5]);
  expect(at(24)).toEqual([6_00_000, 5_79_006]);
  expect(at(40)).toEqual([6_00_000, 5_79_006]);
  const once = policyPlan(ONCE)!;
  expect([standing(once, 14).got, standing(once, 15).got]).toEqual([0, 5_40_000_00]);
});
test("knows when everything that was paid is back, or that it never is", () => {
  expect(recoveredAfter(policyPlan(YEARLY)!)).toBeNull();
  expect(recoveredAfter(policyPlan(YEARLY.replace("48,250.50", "60,000.00"))!)).toBe(22);
  expect(recoveredAfter(policyPlan(ONCE)!)).toBe(15);
  expect(recoveredAfter(policyPlan(ONCE.replace("5,40,000", "4,90,000"))!)).toBeNull();
});
test("works out the yearly growth that the figures come to", () => {
  // Less comes back than goes in, so no rate of growth can explain it.
  expect(growth(policyPlan(YEARLY)!)).toBeNull();
  // 50,000 a year for ten years that becomes 5,40,000 after fifteen. Checked by putting the rate back in.
  const rate = growth(policyPlan(ONCE)!)!;
  expect(rate).toBe(0.7);
  // One payment of 50,000 that becomes 53,500 after a year grew by 7%.
  expect(growth(policyPlan(ONCE.replace("10 years", "1 year").replace("5,40,000", "53,500").replace("15 years", "1 years"))!)).toBe(7);
  // Twice as much back over 24 years: the payments and the money, both moved to the first day at this rate, are equal.
  const double = growth(policyPlan(YEARLY.replace("48,250.50", "1,00,000.00"))!)! / 100;
  const worth = (each: number, from: number) => Array.from({ length: 12 }, (_, i) => each / (1 + double) ** (from + i)).reduce((a, b) => a + b);
  expect(Math.abs(worth(1_00_000, 13) / worth(50_000, 0) - 1)).toBeLessThan(0.01);
});
test("a bonus that comes at the end makes the money grow faster", () => {
  const plan = policyPlan(ONCE)!;
  expect(growth(plan, 0)).toBe(growth(plan));
  // 5,40,000 with a bonus of 3,64,500. Every payment, grown at this rate until the end, comes to about as much.
  const rate = growth(plan, 3_64_500_00)!;
  expect(rate).toBe(5.7);
  const grown = Array.from({ length: 10 }, (_, i) => 50_000 * (1 + rate / 100) ** (15 - i)).reduce((a, b) => a + b);
  expect(Math.abs(grown / 9_04_500 - 1)).toBeLessThan(0.01);
  // Less comes back every year than went in, and the bonus makes up for it.
  expect(growth(policyPlan(YEARLY)!, 20_994_00)).toBeNull();
  expect(growth(policyPlan(YEARLY)!, 4_32_000_00)).toBeGreaterThan(2);
});
test("works out what comes back to somebody who leaves early, from the paper's own table", () => {
  const paper = `${YEARLY}\n${LEAVING}`;
  const [plan, rules] = [policyPlan(paper)!, leavingRules(paper)!];
  expect(rules).toMatchObject({ least: 3, isLeast: true });
  expect(leaveAfter(plan, rules, 4)).toMatchObject({ percent: 40, paid: 2_00_000_00, back: 80_000_00 });
  // Where the share depends on something else, such as age, the smaller one is the safe one.
  expect(leaveAfter(plan, rules, 5)).toMatchObject({ percent: 35, paid: 2_50_000_00, back: 87_500_00 });
  // The table gives 20% for the second year, but nothing is due before three years' premiums are paid.
  expect(leaveAfter(plan, rules, 2)).toMatchObject({ percent: 0, paid: 1_00_000_00, back: 0 });
  expect(leaveAfter(plan, rules, 4)!.quotes).toEqual(["Guaranteed Surrender Value (% of total premiums paid)", "4 40% 40%"]);
  // The table stops at six years, and the one about bonuses is another table.
  expect(leaveAfter(plan, rules, 7)).toBeNull();
});
test("reads the same table when a scan gives it a column at a time, or with bars", () => {
  const columns = LEAVING.replace(/^1 0%[^]*?(?=\nSurrender value of bonuses)/m, "1\n2\n3\n4\n5\n6\n0%\n20%\n25%\n40%\n40%\n40%\n0%\n20%\n25%\n40%\n35%\n40%");
  const bars = LEAVING.replace(/^(\d) (\S+%) (\S+%)$/gm, "| $1 | $2 | $3 |");
  for (const paper of [columns, bars]) expect(leavingRules(paper)?.shares).toEqual(leavingRules(LEAVING)!.shares);
});
test("reads a rule that is written as a sentence", () => {
  const paper = `${ONCE}\nStopping early. If premiums are not paid for the first 2 full years, the policy lapses and no money is payable.\nSurrender. A policy surrendered in the third year pays 35% of the total premiums paid.`;
  const [plan, rules] = [policyPlan(paper)!, leavingRules(paper)!];
  expect(leaveAfter(plan, rules, 3)).toMatchObject({ percent: 35, paid: 1_50_000_00, back: 52_500_00, quotes: ["A policy surrendered in the third year pays 35% of the total premiums paid."] });
  expect(leaveAfter(plan, rules, 1)).toMatchObject({ back: 0 });
  // The paper gives no figure for these years.
  expect([leaveAfter(plan, rules, 2), leaveAfter(plan, rules, 6)]).toEqual([null, null]);
});
test("says nothing about leaving early where the paper leaves a doubt", () => {
  for (const [why, paper] of [
    ["no rule for when anything is due", LEAVING.replace(/• .*\n/, "")],
    ["two rules that disagree", LEAVING.replace("• The first three years' premiums", "• The first two years' premiums; or\n• The first three years' premiums")],
    ["a part of the premiums is left out", "Surrender value is payable after the first two years' premiums. In the third year it is 30% of the premiums paid, excluding the first year's premium."],
    ["nothing about leaving", YEARLY],
  ] as const) expect(leavingRules(paper), why).toBeNull();
  // Once money has started to come back, the paper takes it off, so the share alone is not the answer.
  const late = LEAVING.replace("6 40% 40%", Array.from({ length: 12 }, (_, i) => `${i + 6} 40% 40%`).join("\n"));
  const plan = policyPlan(`${YEARLY}\n${late}`)!;
  expect(leaveAfter(plan, leavingRules(late)!, 12)).not.toBeNull();
  expect(leaveAfter(plan, leavingRules(late)!, 13)).toBeNull();
});

import { publicDocs } from "@yaani/core";
import { expect, test } from "vitest";
import { addMonths } from "@/lib/day";
import { loanPlan, dueBy, standingAfter } from "@/lib/loan-plan";

/** The made-up sample loan. */
const TERMS = publicDocs["udaan-loan-v1"].terms;
const LINES = TERMS.split("\n");

test("reads a loan's money from its own lines, in paise", () => {
  expect(loanPlan(TERMS)).toEqual({
    each: 5_258_00, months: 18, total: 94_644_00, borrowed: 80_000_00, received: 76_400_00, cost: 18_244_00,
    rate: 28.3, first: null, isFloating: false, quotes: { pays: [LINES[3]], gets: [LINES[0], LINES[1]] },
  });
});
test("without the amount that reaches the bank, the cost is over the loan and there is no yearly rate", () => {
  expect(loanPlan("Loan amount: 80,000\nEMI: 5,258 for 18 months")).toMatchObject({ received: null, cost: 14_644_00, rate: null });
});
test.each([
  ["no loan at all", "Monthly instalment: 500\nTerm: 12 months"],
  ["no instalment", "Loan amount: 80,000\nTenure: 18 months"],
  ["more reaches the bank than the loan", "Loan amount: 70,000\nNet disbursed: 76,400\nEMI: 5,258 for 18 months"],
  ["the instalments don't pay it back", "Loan amount: 80,000\nEMI: 1,000 for 18 months"],
  ["two different instalments", "Loan amount: 80,000\nEMI: 5,258\nEMI: 5,500\nTenure: 18 months"],
  ["a gym", publicDocs["dumroo-gym-v1"].terms],
])("works nothing out where the paper leaves a doubt: %s", (_, paper) => expect(loanPlan(paper)).toBeNull());

test("takes the first instalment's date from the paper only if it is full and agrees with the last one", () => {
  const first = (extra: string) => loanPlan(`${extra}\n${TERMS}`)!.first;
  expect(first("First EMI Date: 05/02/2027")).toBe("2027-02-05");
  expect(first("Date of first instalment: 5 February 2027\nLast EMI date: 05/07/2028")).toBe("2027-02-05");
  expect(first("First EMI Date: 05/02/2027\nLast EMI date: 05/09/2028")).toBeNull();
  expect(first("First EMI Date: 05/02/2027\nEMI start date: 05/03/2027")).toBeNull();
  expect(first("First EMI Date: February")).toBeNull();
});
test("says when the instalments can change", () => {
  expect(loanPlan(`${TERMS}\nThe rate is floating and linked to the repo rate.`)!.isFloating).toBe(true);
});

test("adds months, and keeps to the last day of a short month", () => {
  expect(addMonths("2027-02-05", 17)).toBe("2028-07-05");
  expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
  expect(addMonths("2027-01-31", 2)).toBe("2027-03-31");
  expect(addMonths("2027-12", 1)).toBe("2028-01");
});
test("counts the instalments that have come due, also after a short month", () => {
  const plan = loanPlan(TERMS)!;
  const cases = [["2027-02-05", "2027-02-04", 0], ["2027-02-05", "2027-02-05", 1], ["2027-02-05", "2027-05-04", 3], ["2027-01-31", "2027-02-28", 2], ["2020-01-01", "2027-01-01", 18]] as const;
  for (const [first, day, due] of cases) expect(dueBy(plan, first, day), day).toBe(due);
});
test("works out what is paid and what is left", () => {
  const plan = loanPlan(TERMS)!;
  expect(standingAfter(plan, 6)).toEqual({ done: 6, paid: 31_548_00, left: 12, owed: 63_096_00 });
  expect(standingAfter(plan, 40)).toEqual({ done: 18, paid: 94_644_00, left: 0, owed: 0 });
});

import { expect, test } from "vitest";
import { buildDoc } from "../build";
import { grade } from "../grade";
import { loanFixture } from "../server";
import type { CheckStep, Step } from "../types";

const steps: readonly Step[] = loanFixture.steps;
const check = (id: string) => steps.find((s): s is CheckStep => s.kind === "check" && s.id === id)!;
const fee = check("check1");
const late = check("check2");
const verdict = (step: CheckStep, original: string, version: "first" | "retry" = "first") =>
  grade({ question: step[version], version, lang: "en", isFollowUp: false, original }).verdict;

test.each([
  "The processing charge takes 3600 off the top. I'm short by that much.",
  "After the lender deducts the processing charge I'll receive 76400.",
  "No chance of covering the full 80000 with this loan. The bank keeps 3600.",
  "Only 76400 will land in my bank account. They charge the processing fee up front.",
  "After the bank takes its fee, 76400 gets deposited into my account.",
  "The lender takes 3600 out of the loan upfront. I'll be that much short.",
  "I'll need to cover the balance myself because the processing fee eats up 3600.",
  "That leaves me with 76400 for my course.",
  "I'm 3600 short because they deduct the processing fee straight away and I won't get it back.",
])("understands the deduction and its consequence in %s", (text) => {
  expect(verdict(fee, text)).toBe("correct");
});

test("the fee, deposit and missing amount are distinct, especially on retry", () => {
  const reply = (cut: number, net: number, gap: number) =>
    `The processing fee takes ${cut} off the top, so ${net} lands in my account. I'm short ${gap}.`;
  expect(verdict(fee, reply(3600, 76400, 1600), "retry")).toBe("correct");
  expect(verdict(fee, reply(3600, 76400, 3600), "retry")).not.toBe("correct");
  expect(verdict(fee, reply(76400, 3600, 3600))).not.toBe("correct");
  expect(verdict(fee, "76400 lands in my account so I'm short by that much")).not.toBe("correct");
  expect(verdict(fee, "The fee eats up 3600 so I'll be short by that much", "retry")).not.toBe("correct");
});

test("when the question asks what arrives, 'that much short' still refers to the gap", () => {
  const line = "We deduct a fee of Rs. 2500 from Rs. 50000 before payment.";
  const { fixture } = buildDoc({
    id: "test", company: "Fictional", terms: line,
    clauses: [{ kind: "cut_first", figures: { total: { line, value: 50000 }, fee: { line, value: 2500 } } }],
  });
  const step = fixture.steps.find((s): s is CheckStep => s.kind === "check")!;
  expect(verdict(step, "47500 lands in my account")).toBe("correct");
  expect(verdict(step, "47500 lands in my account, so I'm short by that much")).not.toBe("correct");
});

test.each([
  "Maybe 76400 lands in my account.",
  "Will 76400 land in my account?",
  "No chance of paying 3600 with this. They take 3600.",
  "3600 lands in my bank account.",
  "76400 gets deposited into the lender's account.",
  "They'll deposit 3600 into my bank account after the fee is deducted.",
  "76400 lands in my account but it covers the course.",
  "3600 short because they deduct the fee and I get it back.",
  "I'm short 3600 and they charge the fee next month.",
  "My brother will have to find the balance himself. 76400 lands in my account.",
])("declines an uncertain or inconsistent fee explanation in %s", (text) => {
  expect(verdict(fee, text)).not.toBe("correct");
});

test.each([
  "On top of what I already owe I'll have to pay another 1000.",
  "A thousand, that's the total late charge.",
  "I need to set aside 1000 extra for the penalties.",
  "That brings the penalty to 1000.",
  "I'm out a thousand altogether, apart from my regular payments.",
  "I'm a thousand out of pocket for both missed instalments.",
  "For both of them together. That comes to a thousand.",
  "I'll have to budget an extra thousand for the charges.",
])("recognises a total for the current number of misses in %s", (text) => {
  expect(verdict(late, text)).toBe("correct");
  expect(verdict(late, text, "retry")).not.toBe("correct");
});

test("adding another penalty must use the current rate, previous total and correct result", () => {
  const reply = (rate: number, previous: number, total: number) =>
    `Another ${rate} on top of ${previous} makes ${total} in all.`;
  expect(verdict(late, reply(500, 500, 1000))).toBe("correct");
  expect(verdict(late, reply(500, 1000, 1500), "retry")).toBe("correct");
  for (const bad of [reply(600, 900, 1500), reply(500, 500, 1500), reply(500, 1000, 1400)]) {
    expect(verdict(late, bad, "retry")).not.toBe("correct");
  }
});

test.each([
  "I might need to set aside 1000 extra for the charges.",
  "I'd have to budget 1000 extra per month.",
  "I'm a thousand out of pocket for each missed instalment.",
  "For both of them together? That comes to a thousand.",
  "I'd have to pay another 1000 for three missed payments.",
  "I'm out 1000 on each missed payment.",
  "500 each, that's the combined penalty, so 1000.",
  "1000. 500 for one. That's the total charge.",
  "1000. 1500 for three. That's the total charge.",
  "That brings the penalty to 1000, or maybe not.",
  "That brings the penalty to 1000, except the second fee is waived.",
  "Does that bring the penalty to 1000?",
  "Both instalments put together. That comes to a thousand.",
  "Both payments put together, 1000.",
  "Both payments together, that works out to 1000.",
])("declines an ambiguous or conflicting total in %s", (text) => {
  expect(verdict(late, text)).not.toBe("correct");
});

test("understands ordinary descriptions of the bill, the credit and the combined charge", () => {
  expect(verdict(fee, "No, what I receive is 76400 and the college needs the full 80000.")).toBe("correct");
  expect(verdict(fee, "What I get is 80000 and the institute wants 76400.")).not.toBe("correct");
  expect(verdict(late, "Both payments put together, the penalty is 1000.")).toBe("correct");
  expect(verdict(late, "Both payments put together, the penalty is 1500.", "retry")).not.toBe("correct");
  expect(verdict(late, "500 three times works out to 1500 extra for us.", "retry")).toBe("correct");
  expect(verdict(late, "750 two times works out to 1500 extra.", "retry")).not.toBe("correct");
  expect(verdict(late, "I owe another 1000 on top of my usual dues.")).toBe("correct");
  expect(verdict(late, "As a penalty, 1000 must be paid.")).toBe("correct");
  expect(verdict(late, "As a penalty, 1500 must be paid.")).not.toBe("correct");
  expect(verdict(late, "I might owe another 1000 on top of my usual dues.")).not.toBe("correct");
});

test("the admission bill and a personal contribution are separate claims", () => {
  const reply = (bill: number, gap: number) =>
    `The full ${bill} is due on admission, so we have to put in ${gap} ourselves.`;
  expect(verdict(fee, reply(80000, 3600))).toBe("correct");
  expect(verdict(fee, reply(78000, 1600), "retry")).toBe("correct");
  expect(verdict(fee, reply(80000, 1600), "retry")).not.toBe("correct");
  expect(verdict(fee, reply(3600, 76400))).not.toBe("correct");
  expect(verdict(fee, reply(80000, 76400))).not.toBe("correct");
  expect(verdict(fee, "The full 80000 is due at admission.")).not.toBe("correct");
  expect(verdict(fee, "They have to put in 3600 themselves.")).not.toBe("correct");
});

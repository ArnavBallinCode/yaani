import { expect, test } from "vitest";
import { loanFixture } from "../fixtures/server";
import { grade } from "../grade";

// Plain sentences that people say, and that Sarvam writes when it puts their answers into English.
const [fee, late] = loanFixture.steps.flatMap((step) => (step.kind === "check" ? [step] : []));
type Version = "first" | "retry";
const check = (question: 1 | 2, original: string, version: Version = "first") =>
  grade({ question: (question === 1 ? fee : late)![version], version, lang: "en", isFollowUp: false, original }).verdict;

const FEE_RIGHT = [
  "3,600 rupees will be cut. 76,400 rupees will be left over.",
  "76,400 will remain after the fee.",
  "After the fee, 76,400 is left.",
  "3,600 will be cut and the remaining 76,400 will come.",
  "The remaining 76,400 rupees will be received.",
  "Only 76,400 will be in hand.",
  "76,400 will be available.",
  "If 3,600 is subtracted from 80,000, 76,400 will come.",
  "If the fee of 3,600 is cut, then only 76,400 will come.",
  "If you subtract 3,600 from 80,000, 76,400 is left.",
  "If they cut 3,600, I will get 76,400.",
  "Only 76,400 rupees will be obtained if 3,600 is subtracted.",
  "After the cut, 76,400 will come.",
  "From 80,000, 3,600 will be cut and 76,400 will come.",
  "80,000 less 3,600 is 76,400.",
  "3,600 rupees will be cut. The full fee of 80,000 rupees cannot be paid.",
  "The 80,000 fee cannot be paid because 3,600 will be cut.",
  "The full 80,000 cannot be paid because only 76,400 will come.",
  "The bill of 80,000 will not be covered. 3,600 is short.",
  "It will be short by 3,600 rupees for the bill of 80,000.",
  "3,600 will be short for the 80,000 fee.",
  "The loan will be short by 3,600.",
  "3,600 less will come.",
  "76,400 is not enough for 80,000.",
  "Only 3,600 rupees will be cut, everything else will be received.",
  "3,600 rupees will be cut as the fee from the full 80,000 rupees.",
];
test.each(FEE_RIGHT)("shows that the fee is understood: %s", (said) => expect(check(1, said)).toBe("correct"));

const FEE_HELD = [
  "3,600 rupees will be left over.",
  "80,000 rupees will be left over.",
  "Nothing will be left over.",
  "The remaining 3,600 will come.",
  "Only 3,600 will be in hand.",
  "3,600 will be available.",
  "80,000 will be available.",
  "76,400 will not be available.",
  "If 3,600 is cut from 80,000.",
  "If 3,600 is cut, how much of 80,000 will come",
  "If 3,600 is cut, will 76,400 come",
  "76,400 will come if 3,600 is not cut.",
  "80,000 will come if 3,600 is cut.",
  "76,400 will come if 500 is cut.",
  "After the fee, 3,600.",
  "After the fee is cut, 3,600.",
  "After the fee, 3,600 will come.",
  "After the fee, 80,000 will come.",
  "After the fee.",
  "If 3,600 is cut, 80,000 will come.",
  "If 3,600 is not cut, 76,400 will come.",
  "If 3,600 is cut, 76,400 will not come.",
  "If 3,600 is cut, will 76,400 come?",
  "What if 3,600 is cut, 76,400 will come?",
  "If 76,400 is subtracted from 80,000, 3,600 will come.",
  "If 3,600 is subtracted from 76,400, 80,000 will come.",
  "If 500 is subtracted from 80,000, 76,400 will come.",
  "From 76,400, 3,600 will be cut.",
  "From 80,000, 76,400 will be cut.",
  "80,000 less 3,600 is 76,000.",
  "The full fee of 80,000 cannot be paid.",
  "The full fee of 76,400 cannot be paid because 3,600 will be cut.",
  "The full fee of 3,600 cannot be paid because 76,400 will come.",
  "3,600 rupees will be cut. The full fee of 80,000 rupees can be paid.",
  "It will be short by 3,600 rupees for the bill of 76,400.",
  "It will be short by 76,400 rupees for the bill of 80,000.",
  "It will not be short by 3,600 rupees for the bill of 80,000.",
  "The loan will not be short by 3,600.",
  "3,600 less will not come.",
  "76,400 less will come.",
  "80,000 is not enough for 76,400.",
  "76,400 is enough for 80,000.",
  "Everything else will be received.",
  "Only 3,600 rupees will be cut, everything will be received.",
  "The fee will be 3,600 less.",
  "3,600 rupees will be cut as the fee from the full 76,400 rupees.",
];
test.each(FEE_HELD)("doesn't open the button: %s", (said) => expect(check(1, said)).not.toBe("correct"));

test("the second try has its own course price", () => {
  expect(check(1, "It will be short by 1,600 rupees for the bill of 78,000.", "retry")).toBe("correct");
  // Yaani has just said 76,400 aloud, so it understands these and asks for the missing part.
  for (const said of ["The full fee of 78,000 cannot be paid because only 76,400 will come.", "76,400 is not enough for 78,000."])
    expect(check(1, said, "retry"), said).toBe("follow_up");
  for (const said of [
    "The full fee of 80,000 cannot be paid because only 76,400 will come.",
    "It will be short by 1,600 rupees for the bill of 80,000.",
    "It will be short by 3,600 rupees for the bill of 78,000.",
    "76,400 is not enough for 80,000.",
    "It will not be enough for 80,000.",
  ]) expect(["correct", "follow_up"], said).not.toContain(check(1, said, "retry"));
});

test.each(["The full fee of 80,000 cannot be paid.", "The bill of 80,000 will not be covered.", "It will not be enough for 80,000."])("a no without a reason is asked how much is missing: %s", (said) =>
  expect(check(1, said)).toBe("follow_up"));

const LATE_RIGHT = [
  "For two delays, 1000 rupees.",
  "1000 rupees in total for the two delays.",
  "For two delays combined, 1000 rupees penalty.",
  "For missing two times, 1000 rupees.",
  "If it is late two times, a charge of 1000 rupees will come.",
  "If it is late two times, there will be 1000 rupees.",
  "If I am late two times, 1000 rupees will be charged.",
  "If we miss it two times, a charge of 1000 rupees will happen.",
  "If both instalments are late, 1000 rupees must be paid.",
  "500 for each delay, so 1000 for two.",
  "500 rupees for each mistake, 1000 rupees for two.",
  "For each installment, it is 500 rupees, so it will be 1000.",
  "For each delay, 500 rupees, so 1000 rupees.",
  "A late fee of 1000 rupees will come.",
  "The fine is coming to 1000 rupees.",
  "A fine of thousand rupees must be paid for two installments.",
  "1000 rupees will go as a fine.",
];
test.each(LATE_RIGHT)("shows that the late charge is understood: %s", (said) => expect(check(2, said)).toBe("correct"));

const LATE_HELD = [
  "For two delays, 500 rupees.",
  "For three delays, 1000 rupees.",
  "For each delay, 1000 rupees.",
  "1000 for each delay.",
  "500 for each delay.",
  "500 for each delay, so 1500 for two.",
  "500 rupees for each mistake.",
  "1000 rupees for each mistake.",
  "For each installment, it is 1000 rupees.",
  "For each installment, it is 1000 rupees, so it will be 1000.",
  "If it is late one time, a charge of 1000 rupees will come.",
  "If it is late three times, a charge of 1000 rupees will come.",
  "If it is late two times, a charge of 500 rupees will come.",
  "If it is late two times, a charge of 1000 rupees will not come.",
  "If it is late two times, no charge of 1000 rupees will come.",
  "If it is late two times, will a charge of 1000 rupees come?",
  "If it is not late two times, a charge of 1000 rupees will come.",
  "If it is late two times, 1000 rupees will come.",
  "If it is late two times.",
  "If both instalments are late, 1000 rupees must be paid each time.",
  "If both instalments are not late, 1000 rupees must be paid.",
  "If both instalments are late, 500 rupees must be paid.",
  "There will not be 1000 rupees.",
  "There will be 1000 rupees in my account.",
  "There will be 1000 rupees left.",
  "A late fee of 1000 rupees will not come.",
  "The fine is not coming to 1000 rupees.",
  "1000 rupees will go as an instalment.",
  "1000 rupees will go into my account.",
  "Without delay, 1000 rupees.",
  "No delay, 1000 rupees.",
  "A couple of thousand rupees.",
  "A fine of a couple of thousand rupees.",
];
test.each(LATE_HELD)("doesn't open the button: %s", (said) => expect(check(2, said)).not.toBe("correct"));

test("three missed instalments need their own total", () => {
  expect(check(2, "If it is late three times, a charge of 1500 rupees will come.", "retry")).toBe("correct");
  expect(check(2, "For three delays, 1500 rupees.", "retry")).toBe("correct");
  for (const said of ["If it is late two times, a charge of 1500 rupees will come.", "If both instalments are late, 1500 rupees must be paid.", "For two delays, 1000 rupees."])
    expect(check(2, said, "retry"), said).not.toBe("correct");
});

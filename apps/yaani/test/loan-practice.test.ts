import { expect, test } from "vitest";
import { gradePractice, practiceQuestion } from "@/lib/loan-practice";

const loan = { received: 95_500, instalment: 9_333, months: 12 };

test.each(["en", "hi", "mr"] as const)("practice in %s uses the bank credit and actual instalments, with fresh retry answers", (lang) => {
  for (const [topic, first, second] of [["course", 500, 1500], ["budget", 19666, 20166]] as const) {
    const question = practiceQuestion(loan, lang, topic, false);
    const retry = practiceQuestion(loan, lang, topic, true);
    expect(question.prompt).toContain(topic === "course" ? "₹95,500" : "₹9,333");
    expect(question.explanation).toContain("= ₹" + first.toLocaleString("en-IN"));
    expect(retry.prompt).not.toBe(question.prompt);
    expect(gradePractice(String(first), question.answerPaise)).toBe("correct");
    expect(gradePractice(String(first), retry.answerPaise)).toBe("wrong");
    expect(gradePractice(String(second), retry.answerPaise)).toBe("correct");
  }
});

test("one instalment and fractional rupees are used exactly as shown", () => {
  const question = practiceQuestion({ received: 600, instalment: 700.05, months: 1 }, "en", "budget", false);
  expect(question.explanation).toContain("1 × ₹700.05 + ₹1,000 = ₹1,700.05");
  expect(gradePractice("₹ १,७००.०५", question.answerPaise)).toBe("correct");
  expect(gradePractice("1700.04", question.answerPaise)).toBe("wrong");
});

test("only a single unambiguous rupee amount is accepted", () => {
  for (const text of ["", "yes I understood", "हाँ", "समजलं", "500?", "500%", "500 percent", "500 or 600", "500 500", "5,00", "5 00", "₹500 महीने", "500.001", "-500", "5e2", "0".repeat(1001) + "500"]) {
    expect(gradePractice(text, 50_000), text).toBe("unclear");
  }
  expect(gradePractice("₹1,23,456", 12_345_600)).toBe("correct");
  expect(gradePractice("५००.०", 50_000)).toBe("correct");
});

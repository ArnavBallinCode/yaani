import { expect, test } from "vitest";
import { measure, orderFor, sheet, studyFile, topics } from "@/lib/impact";

test("the two orders reverse the sheets, not the wording or the costs", () => {
  const x = sheet("xy", "before"), y = sheet("xy", "after");
  expect(sheet("yx", "before")).toEqual(y);
  expect(sheet("yx", "after")).toEqual(x);
  expect(orderFor("xy")).toBe("xy");
  expect(orderFor("yx")).toBe("yx");
  expect(["xy", "yx"]).toContain(orderFor("unknown"));
  expect(topics.map(t => x.questions[t].answer)).toEqual(["₹48,500", "₹600", "A"]);
  expect(topics.map(t => y.questions[t].answer)).toEqual(["₹57,500", "₹800", "B"]);
  for (const { questions } of [x, y]) {
    for (const question of Object.values(questions)) {
      expect(question.options.filter(value => value === question.answer)).toHaveLength(1);
    }
  }
});

test("paying less each month for longer costs more on X and less on Y", () => {
  const x = sheet("xy", "before"), y = sheet("xy", "after");
  for (const { terms: { loan, a, b }, questions } of [x, y]) {
    expect(b[0]).toBeLessThan(a[0]);
    expect(b[1]).toBeGreaterThan(a[1]);
    const [winner, other] = questions.cheaper.answer === "A" ? [a, b] : [b, a];
    expect(winner[0] * winner[1]).toBeGreaterThan(loan);
    expect(winner[0] * winner[1]).toBeLessThan(other[0] * other[1]);
  }
  expect(x.questions.cheaper.working).toBe("A · ₹4,600 × 12 = ₹55,200\nB · ₹3,200 × 18 = ₹57,600");
  expect(y.questions.cheaper.working).toBe("A · ₹5,500 × 13 = ₹71,500\nB · ₹3,800 × 18 = ₹68,400");
});

test("only a complete single choice for each question scores, and the export omits answers", () => {
  const form = new FormData();
  const x = sheet("xy", "before"), y = sheet("xy", "after");
  form.set("credit", "₹50,000");
  form.set("late", "?");
  expect(measure(x, form, 5)).toBeNull();
  form.set("cheaper", "Yes, I understood");
  expect(measure(x, form, 5)).toBeNull();
  form.set("cheaper", "A");
  form.set("assisted", "on");
  const before = measure(x, form, 5.8)!;
  expect(before).toEqual({ credit: "incorrect", late: "unsure", cheaper: "correct", assisted: true, correct: 1, seconds: 6 });
  form.append("cheaper", "B");
  expect(measure(x, form, 6)).toBeNull();
  form.delete("assisted");
  for (const t of topics) form.set(t, y.questions[t].answer);
  form.set("extra", "private");
  const after = measure(y, form, 10)!;
  expect(after.correct).toBe(3);
  expect(after.assisted).toBe(false);
  const file = studyFile("hi", "xy", before, after);
  expect(JSON.parse(file)).toEqual({ study: "yaani-loans-v2", language: "hi", order: "xy", before, after });
  expect(file).not.toMatch(/private|₹/);
});

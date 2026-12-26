import { expect, test } from "vitest";
import { measure, orderFor, sheet, studyFile, topics } from "@/lib/impact";

test("the two orders reverse the sheets, not the wording or the costs", () => {
  const x = sheet("xy", "before"), y = sheet("xy", "after");
  expect(sheet("yx", "before")).toEqual(y);
  expect(sheet("yx", "after")).toEqual(x);
  expect(orderFor("yx")).toBe("yx");
  expect(["xy", "yx"]).toContain(orderFor("unknown"));
  expect(topics.map(t => x.questions[t].answer)).toEqual(["₹48,500", "₹600", "A"]);
  expect(topics.map(t => y.questions[t].answer)).toEqual(["₹57,500", "₹800", "B"]);
  for (const { questions, terms: { a, b } } of [x, y]) {
    expect((a[0] - b[0]) * (a[0] * a[1] - b[0] * b[1])).toBeLessThan(0);
    for (const question of Object.values(questions)) {
      expect(question.options.filter(value => value === question.answer)).toHaveLength(1);
    }
  }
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
  expect(JSON.parse(file)).toEqual({ study: "yaani-loans-v1", language: "hi", order: "xy", before, after });
  expect(file).not.toMatch(/private|₹/);
});

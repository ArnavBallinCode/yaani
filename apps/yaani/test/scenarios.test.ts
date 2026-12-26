import { test, expect } from "vitest";
import { simulate, intent } from "@/lib/scenarios";
const a = { borrowed: 80000, received: 76400, instalment: 5258, months: 18 };
test("quote-driven scenarios in paise", () => {
  expect(simulate(a, "miss", 3, 500.05)?.change).toBe(1500.15);
  expect(simulate(a, "close", 6, 55000)?.after).toBe(10148);
  expect(simulate(a, "waive", null, 3600)?.after).toBe(14644);
  expect(simulate(a, "extend", 24, 4200)?.change).toBe(6156);
  expect(simulate(a, "waive", null, 3601)).toBeNull();
  expect(simulate(a, "close", 6, null)).toBeNull();
  expect(simulate(a, "miss", 1.5, 500)).toBeNull();
  expect(simulate(a, "extend", 10, 4200)).toBeNull();
  expect(intent("किस्त नहीं भर पाया")).toBe("miss");
  expect(intent("मुदत वाढवली तर")).toBe("extend");
  expect(intent("miss or close")).toBeNull();
});

import { suggestedCount, fixedPenalty } from "@/lib/scenarios";
test("spoken counts never mix rupees, alternatives or additional months into the term", () => {
  expect(suggestedCount("What if I miss three payments?", "en")).toBe("3");
  expect(suggestedCount("अगर तीन किस्तें नहीं भर पाया", "hi")).toBe("3");
  expect(suggestedCount("३ हप्ते चुकले तर", "mr")).toBe("3");
  expect(suggestedCount("extend by 6 months", "en")).toBe("");
  expect(suggestedCount("miss two or three", "en")).toBe("");
  expect(suggestedCount("miss ₹400", "en")).toBe("");
});
test("only a single unconditional quoted charge can be selected", () => {
  const line = "Late charge: ₹500 per missed instalment.";
  expect(fixedPenalty(line)).toEqual({ line, amount: 500 });
  expect(fixedPenalty(line + " Unless waived.")).toBeNull();
  expect(fixedPenalty(line + "\nLate fee: ₹200 per missed instalment.")).toBeNull();
});

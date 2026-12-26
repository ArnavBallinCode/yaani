import { test, expect } from "vitest";
import { payLater, valid, totals } from "@/lib/savings";
test("pay later counts upfront charges once and refuses impossible input", () => {
  expect(payLater(10000, 1000, 125.25, 1500, 6)).toEqual({ paid: 10125.25, difference: 125.25 });
  expect(payLater(10000, 0, 0, 1000, 10)?.difference).toBe(0);
  expect(payLater(10000, 0, 0, 1000, 1.2)).toBeNull();
  expect(payLater(10000, 0, -1, 1000, 10)).toBeNull();
});
test("potential differences stay separate from actual refunds", () => {
  const date = "2026-12-25";
  expect(
    totals([
      { date, kind: "comparison", paise: 10000 },
      { date, kind: "refund", paise: 501 },
      { date, kind: "charge", paise: 990 },
    ]),
  ).toEqual({ potential: 100, refunds: 5.01, charges: 9.9, offers: 2 });
  expect(valid({ date: "2026-02-31", kind: "deadline", paise: 0 })).toBe(false);
  expect(valid({ date, kind: "refund", paise: 0 })).toBe(false);
});

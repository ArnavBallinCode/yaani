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

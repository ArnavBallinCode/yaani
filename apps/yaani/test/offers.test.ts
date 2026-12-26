import { expect, test } from "vitest";
import { compareOffers } from "@/lib/offers";
const a = { borrowed: 80000, received: 76400, instalment: 5258, months: 18 };
const b = { ...a, instalment: 4200, months: 24 };
test("compare equal proceeds, even when the smaller EMI costs more", () => {
  expect(compareOffers({ a, b, lang: "en" }).delta).toBe(6156);
  expect(compareOffers({ a: b, b: a, lang: "mr" }).delta).toBe(-6156);
  expect(compareOffers({ a, b: { ...a, received: 76000 }, lang: "hi" }).delta).toBeNull();
  expect(compareOffers({ a, b: a, lang: "en" }).delta).toBe(0);
  expect(() => compareOffers({ a, b: { ...b, months: 2.5 }, lang: "en" })).toThrow();
});

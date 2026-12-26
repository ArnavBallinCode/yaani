import { expect, test } from "vitest";
import { loanCost, type LoanCost } from "./loan";

const flat = { borrowed: 100_000, received: 95_500, instalment: 9_333, months: 12, told: 12 };

test("a flat 12% with a fee is far more than 12%", () => {
  expect(loanCost({ ...flat, listed: 2_500 })).toEqual({
    paid: 111_996, cost: 16_496, cut: 4_500, unlisted: 2_000, rate: 30.5,
    fair: { instalment: 8_885, extra: 5_377, isFlat: true },
  });
});
test("an honest loan costs what was said", () => {
  const cost = loanCost({ borrowed: 100_000, received: 100_000, instalment: 8_884.88, months: 12, told: 12 }) as LoanCost;
  expect(cost).toMatchObject({ rate: 12, cut: 0, unlisted: null, fair: { extra: 0, isFlat: false } });
});
test("the rate really does turn the instalments back into the money that arrived", () => {
  for (const [received, instalment, months] of [[76_400, 7_200, 12], [500_000, 11_122, 60], [2_500_000, 21_696, 240], [10_000, 13_000, 1]] as const) {
    const { rate } = loanCost({ borrowed: received, received, instalment, months }) as LoanCost;
    let owed: number = received;
    for (let i = 0; i < months; i++) owed = owed * (1 + rate / 1200) - instalment;
    // Within what rounding the rate to one decimal can move it.
    expect(Math.abs(owed)).toBeLessThan((received * months * 0.05 / 1200) * (1 + rate / 1200) ** months + 1);
  }
});
test("no interest is a rate of nothing, and one instalment is never called flat", () => {
  expect(loanCost({ borrowed: 12_000, received: 12_000, instalment: 1_000, months: 12, told: 0 })).toMatchObject({ rate: 0, cost: 0, fair: { instalment: 1_000, extra: 0, isFlat: false } });
  expect(loanCost({ borrowed: 10_000, received: 10_000, instalment: 10_100, months: 1, told: 12 })).toMatchObject({ rate: 12, fair: { isFlat: false } });
});
test("fees that are all listed leave nothing unlisted", () => {
  expect(loanCost({ ...flat, listed: 5_000 })).toMatchObject({ unlisted: 0 });
});
test.each([
  [{ received: 120_000 }, "received_more"], [{ instalment: 5_000 }, "pays_too_little"], [{ months: 0 }, "out_of_range"], [{ months: 1.5 }, "out_of_range"],
  [{ borrowed: Number.NaN }, "out_of_range"], [{ told: -1 }, "out_of_range"], [{ listed: -5 }, "out_of_range"], [{ instalment: 1e12 }, "out_of_range"],
])("%j is refused as %s", (change, why) => { expect(loanCost({ ...flat, ...change })).toBe(why); });

test("payment totals, deductions and gaps retain exact paise", () => {
  expect(loanCost({ ...flat, received: 95_500.50, instalment: 9_333.25, listed: 4_499.49 })).toMatchObject({
    paid: 111_999, cost: 16_498.50, cut: 4_499.50, unlisted: 0.01,
  });
  expect(loanCost({ borrowed: 1, received: 0.87, instalment: 0.29, months: 3 })).toMatchObject({
    paid: 0.87, cost: 0, cut: 0.13,
  });
});

test.each(["borrowed", "received", "instalment", "listed"])("refuses fractional paise in %s", (field) => {
  expect(loanCost({ ...flat, [field]: 123.456 })).toBe("out_of_range");
});

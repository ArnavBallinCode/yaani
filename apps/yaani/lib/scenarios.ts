import type { Loan } from "@yaani/core";
export type Scenario = "miss" | "close" | "waive" | "extend";
export function intent(question: string) {
  const matches = (
    [
      ["miss", /miss|late|skip|चूक|छूट|देरी|नहीं भर|नहीं चुका|उशीर|थक|चुकल/i],
      ["close", /clos|foreclos|early|prepay|repay after|जल्दी|बंद|आधी|लवकर/i],
      ["waive", /waiv|remov|माफ|हटा|काढ/i],
      ["extend", /extend|longer|tenure|बढ़|बढ|वाढ/i],
    ] as const
  ).filter(([, regex]) => regex.test(question));
  return matches.length === 1 ? matches[0]![0] : null;
}
const paise = (n: number) => Math.round(n * 100);
export function simulate(o: Loan, mode: Scenario, count: number | null, amount: number | null) {
  if (amount === null || !Number.isFinite(amount) || amount <= 0 || amount > 1e9 || paise(amount) / 100 !== amount)
    return null;
  const fee = paise(amount),
    emi = paise(o.instalment),
    net = paise(o.received),
    before = emi * o.months - net;
  let change = 0;
  if (mode === "waive") {
    if (fee > paise(o.borrowed) - net) return null;
    change = -fee;
  } else {
    if (count === null || !Number.isInteger(count) || count < 1 || count > 480) return null;
    if (mode === "miss" && count <= o.months) change = count * fee;
    else if (mode === "close" && count < o.months) change = fee - (o.months - count) * emi;
    else if (mode === "extend" && count > o.months) change = fee * count - emi * o.months;
    else return null;
  }
  if (before + change < 0) return null;
  return { before: before / 100, after: (before + change) / 100, change: change / 100 };
}

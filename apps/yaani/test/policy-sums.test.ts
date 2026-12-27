import { expect, test } from "vitest";
import { coverOnDeath, howItIsPaid, policySums, sayCover, sayGets, sayPays, saysTotal, saySums } from "@/lib/policy-sums";

/** A made-up policy that pays back every year, laid out the way real schedules are. */
const SCHEDULE = `Sum Assured on Maturity ₹ 480,000.00
Annual Survival Benefit ₹ 48,250.50
• 100% of Sum Assured on Maturity divided by Payout Period, if premium paying term is 8 years.
Annualised Premium ₹ 50,000.00
Policy Term 24 Years
Premium Paying Term 12 Years
Payout Period Last 12 years of policy term
Premium Paying Frequency Annual
Total Premium per Frequency ₹ 50,000.00
This is a regular income plan wherein you pay premiums for a limited period of 8 to 12 years.`;
/** Another that pays once, at the end. */
const ONCE = `Annualised Premium: Rs. 50,000
Premium Paying Term: 10 years
Premium Paying Frequency: Annual
Guaranteed Maturity Amount: Rs. 5,40,000`;
const LANGS = ["en", "hi", "mr"] as const;

test("adds up what is paid and what comes back, to the paisa", () => {
  expect(policySums(SCHEDULE)).toEqual({
    pays: { each: 50_000_00, years: 12, total: 6_00_000_00, quotes: ["Annualised Premium ₹ 50,000.00", "Premium Paying Term 12 Years"] },
    gets: { each: 48_250_50, years: 12, total: 5_79_006_00, quotes: ["Annual Survival Benefit ₹ 48,250.50", "Payout Period Last 12 years of policy term"] },
  });
});
test("says what the family gets on a death, and when, in every language", () => {
  const paper = `${SCHEDULE}\nSum Assured on Death ₹ 700,000.00`;
  const cover = coverOnDeath(paper)!;
  expect(cover).toEqual({ amount: 7_00_000_00, quote: "Sum Assured on Death ₹ 700,000.00" });
  expect(sayCover(cover, "en")).toBe("If the insured person dies, the family gets ₹7,00,000. This is only if all the premiums due by then were paid. Bonuses are not counted.");
  for (const lang of LANGS) expect(sayCover(cover, lang)).toContain("₹7,00,000");
  // Missing, not an amount, or two that disagree: nothing is said.
  for (const unclear of [SCHEDULE, `${SCHEDULE}\nSum Assured on Death is 10 times the premium`, `${paper}\nSum Assured on Death ₹ 900,000.00`]) expect(coverOnDeath(unclear)).toBeNull();
});
test("a policy that pays once is not said to pay every year", () => {
  const sums = policySums(ONCE)!;
  expect(sums.gets).toEqual({ each: 5_40_000_00, years: null, total: 5_40_000_00, quotes: ["Guaranteed Maturity Amount: Rs. 5,40,000"] });
  expect(sayGets(sums, "en")).toBe("You get ₹5,40,000 when the policy ends. Bonuses are not counted.");
  expect(saySums(sums, "en")).toContain("₹40,000 more than you paid");
});
test("reads the same schedule from a table", () => {
  const table = SCHEDULE.split("\n").slice(0, 9).map((line) => line.replace(/^([A-Za-z ]+?) (₹|\d|Last|Annual$)/, "| $1 | $2")).join(" |\n");
  expect(policySums(table)?.pays.total).toBe(6_00_000_00);
});
test("says nothing if a figure is missing, disagrees or is not yearly", () => {
  for (const [from, to] of [
    ["Premium Paying Term 12 Years\n", ""],
    // The amount "on maturity" would be wrong here, because it comes in yearly parts.
    ["Payout Period Last 12 years of policy term\n", ""],
    ["Premium Paying Frequency Annual", "Premium Paying Frequency Monthly"],
    ["Total Premium per Frequency ₹ 50,000.00", "Total Premium per Frequency ₹ 52,000.00"],
    ["Policy Term 24 Years", "Premium Paying Term 10 Years"],
    ["Annual Survival Benefit ₹ 48,250.50", "Annual Survival Benefit 12.5%"],
  ] as const) expect(policySums(SCHEDULE.replace(from, to)), to || from).toBeNull();
  expect(policySums("Rent is Rs. 9,000 a month for 11 months.")).toBeNull();
});
test("says each part simply in every language, with the same figures", () => {
  const sums = policySums(SCHEDULE)!;
  for (const lang of LANGS) {
    for (const [said, figures] of [
      [sayPays(sums, lang), ["₹50,000", "12", "₹6,00,000"]],
      [sayGets(sums, lang), ["₹48,250.50", "12", "₹5,79,006"]],
      [saySums(sums, lang), ["₹6,00,000", "₹5,79,006", "₹20,994"]],
    ] as const) {
      for (const figure of figures) expect(said).toContain(figure);
      expect(said.length).toBeLessThanOrEqual(300);
    }
  }
  expect(saySums(sums, "en")).toContain("₹20,994 less than you paid");
  expect(sayGets(sums, "en")).toContain("not all at once");
});
test("money that comes every year is never shown as one sum at the end", () => {
  const big = "Sum Assured on Maturity ₹ 480,000.00";
  const yearly = ["Annual Survival Benefit ₹ 48,250.50", "Payout Period Last 12 years of policy term"];
  expect(howItIsPaid(SCHEDULE, [big])).toEqual(yearly);
  expect(howItIsPaid(SCHEDULE, [yearly[0]!, big, "Bonus, if any."])).toEqual([...yearly, "Bonus, if any."]);
  expect(howItIsPaid(SCHEDULE, ["Policy Term 24 Years"])).toEqual(["Policy Term 24 Years"]);
  // A policy with no yearly payments really does pay it at the end.
  expect(howItIsPaid(big, [big])).toEqual([big]);
});
test("the check at the end passes only on the whole amount", () => {
  const passes = (answer: string, lang: "en" | "hi" | "mr" = "en") => saysTotal(answer, lang, 50_000, 6_00_000);
  for (const [answer, lang] of [["6,00,000", "en"], ["₹600000", "en"], ["6 lakh rupees", "en"], ["छह लाख", "hi"], ["6 लाख रुपये", "mr"], ["50,000 a year for 12 years, so 6 lakh", "en"]] as const) expect(passes(answer, lang), answer).toBe(true);
  for (const [answer, lang] of [["Yes, I understood", "en"], ["हाँ, समझ गया", "hi"], ["", "en"], ["50,000", "en"], ["12 years", "en"], ["5 lakh", "en"], ["not 6 lakh", "en"], ["6 lakh?", "en"], ["शायद 6 लाख", "hi"], ["6 lakh or 5 lakh", "en"], ["6 लाख नाही", "mr"]] as const) expect(passes(answer, lang), answer).toBe(false);
});

import { expect, test } from "vitest";
import { brokenPromise, forThisCustomer, isTheirMoney } from "@/lib/policy-promise";
import { policySums } from "@/lib/policy-sums";

/** A made-up policy. Its general lines talk about 8 years, but this customer's own row says 12. */
const PAPER = `Sum Assured on Maturity ₹ 482,505.00
Sum Assured on Death ₹ 500,000.00
Annual Survival Benefit ₹ 48,250.50
• 100% of Sum Assured on Maturity divided by Payout Period, if premium paying term is 8 years
• 120% of Sum Assured on Maturity divided by Payout Period, if premium paying term is 10 years or 12 years.
Annualised Premium ₹ 50,000.00
Premium Paying Term 12 Years
Payout Period Last 12 years of policy term
Premium Paying Frequency Annual`;
const sums = policySums(PAPER)!;
const broken = (claim: string, lang: "en" | "hi" | "mr" = "en") => brokenPromise([claim], PAPER, sums, lang);

test("fewer years than the schedule gives is a broken promise, and code says what it costs", () => {
  const found = broken("The customer pays Rs. 50,000 every year for 8 years.")!;
  expect(found.line).toMatchObject({ title: "What you pay", text: "You pay ₹50,000 a year for 12 years. That is ₹6,00,000 in all. You were told 8 years, so that is 4 more years and ₹2,00,000 more." });
  expect(found.quotes).toEqual(["Annualised Premium ₹ 50,000.00", "Premium Paying Term 12 Years"]);
  expect(broken("The customer pays Rs. 50,000 every year for 8 years.", "hi")!.line.text).toBe("आपको हर साल ₹50,000 भरने हैं, 12 साल तक। कुल मिलाकर ₹6,00,000। आपसे 8 साल कहा गया था। यानी 4 साल और ₹2,00,000 ज़्यादा।");
  expect(broken("The customer pays Rs. 50,000 every year for 8 years.", "mr")!.line.text).toBe("तुम्हाला दरवर्षी ₹50,000 भरायचे आहेत, 12 वर्षं. एकूण ₹6,00,000. तुम्हाला 8 वर्षं असं सांगितलं होतं. म्हणजे 4 वर्षं आणि ₹2,00,000 जास्त.");
});
test("one more year is said as one, and nothing is added up from an amount that was told wrong", () => {
  expect(broken("The customer only has to pay the premium for 11 years.")!.line.text).toMatch(/so that is 1 more year and ₹50,000 more\.$/);
  expect(broken("The customer pays Rs. 40,000 every year for 8 years.")!.line.text).toBe("You pay ₹50,000 a year for 12 years. That is ₹6,00,000 in all.");
  expect(broken("The customer pays Rs. 50,000 every year for 15 years.")!.line.text).toBe("You pay ₹50,000 a year for 12 years. That is ₹6,00,000 in all.");
});
test("an amount that is nowhere in the paper is a broken promise too", () => {
  const found = broken("The customer gets Rs. 52,000 every year.")!;
  expect(found.line).toMatchObject({ title: "What you get back", text: "You get ₹48,250.50 a year for 12 years, not all at once. That is ₹5,79,006 in all. Bonuses are not counted." });
  expect(found.quotes).toEqual(["Annual Survival Benefit ₹ 48,250.50", "Payout Period Last 12 years of policy term"]);
  expect(broken("The policy pays Rs. 48,250 every year for 15 years.")!.line.title).toBe("What you get back");
  expect(broken("The customer pays Rs. 4,00,000 in total.")!.line.title).toBe("What you pay");
});
test("what goes in and what comes out are both told apart when one sentence has the two", () => {
  const both = "You pay ₹50,000 a year for 12 years. That is ₹6,00,000 in all. You were told 8 years, so that is 4 more years and ₹2,00,000 more. You get ₹48,250.50 a year for 12 years, not all at once. That is ₹5,79,006 in all. Bonuses are not counted.";
  for (const claim of [
    "The customer gets Rs. 52,000 and pays Rs. 50,000 every year for 8 years.", "The customer will get Rs. 52,000, and has to pay Rs. 50,000 every year, for 8 years.",
    "The customer pays Rs. 50,000 every year for 8 years and then receives Rs. 52,000.", "The customer pays Rs. 50,000 every year for 8 years and the company gives Rs. 52,000 every year.",
    "The term life insurance pays Rs. 52,000 and the customer must pay Rs. 50,000 every year for 8 years.",
  ]) expect(broken(claim), claim).toMatchObject({ line: { title: "What you pay and get back", text: both }, quotes: { length: 4 } });
  // One side is wrong and the other is right, so both are shown, and nothing is called more than it was.
  expect(broken("The customer pays Rs. 50,000 every year for 12 years and gets Rs. 60,000.")!.line.text).toBe("You pay ₹50,000 a year for 12 years. That is ₹6,00,000 in all. You get ₹48,250.50 a year for 12 years, not all at once. That is ₹5,79,006 in all. Bonuses are not counted.");
  expect(broken("The customer pays Rs. 50,000 every year for 12 years and gets Rs. 48,250 every year.")).toBeNull();
});
test("says which claims it has answered, so that the others are still compared", () => {
  const [kind, gets, pays, bonus] = ["The product is term insurance.", "The customer receives Rs. 52,000.", "The customer pays Rs. 50,000 every year for 8 years.", "The customer gets a bonus of Rs. 5,000."];
  expect(brokenPromise([kind, gets, pays, bonus], PAPER, sums, "en")).toMatchObject({ claims: [gets, pays], line: { title: "What you pay and get back" } });
  expect(brokenPromise([kind, bonus], PAPER, sums, "en")).toBeNull();
});
test("a promise that the schedule keeps, or that is only rounded, is left to be compared line by line", () => {
  for (const claim of [
    "The customer pays Rs. 50,000 every year for 12 years.", "The customer pays Rs. 6,00,000 in total.", "The customer gets Rs. 48,000 every year for 12 years.",
    "The customer gets Rs. 5,79,006 in all.", "The customer gets Rs. 4,82,505 at the end.",
  ]) expect(broken(claim), claim).toBeNull();
});
test("code stays out of promises about anything else", () => {
  for (const claim of [
    "The product is term insurance.", "The customer can leave after paying premiums for 3 years.", "The customer can stop paying after 5 years.", "The family gets Rs. 25,00,000 if the customer dies.",
    "The customer gets a life cover of Rs. 25,00,000.", "The customer gets insurance of Rs. 25,00,000.", "The customer gets a bonus of Rs. 5,000 every year.", "The customer pays Rs. 4,200 every month for 12 years.", "The customer can get a loan of Rs. 3,00,000.",
    "The customer pays Rs. 50,000 to get Rs. 60,000.", "If the customer dies, the family gets Rs. 25,00,000.", "The customer gets a tax saving of Rs. 15,000 every year.", "The customer pays a late fee of Rs. 250.", "The money doubles in 8 years.",
  ]) expect(broken(claim), claim).toBeNull();
});

test("rough words about money are theirs when every number is, in any language", () => {
  const eight = "The customer pays Rs. 50,000 every year for 8 years.";
  for (const [said, claim] of [
    ["we have to provide 50000 something money everyear till 8 year", eight], ["हर साल पचास हज़ार देना है आठ साल तक", eight], ["दरवर्षी 50 हजार भरायचे 8 वर्षं", eight],
    ["we will get 52000 something", "The customer gets Rs. 52,000."], ["papa ko 8 saal bharna hai", "The customer pays for 8 years."], ["give 2000 monthly till 3 year", "The customer pays Rs. 2,000 every month for 3 years."],
  ] as const) expect(isTheirMoney(said, claim), said).toBe(true);
  for (const [said, claim] of [
    ["we have to provide 50000 something money everyear till 8 year", "The customer pays Rs. 50,000 every year for 18 years."], ["we will get 52000 something", "The customer gets Rs. 5,20,000."],
    ["in term life insurances", "The product is term insurance."], ["you can stop any time", "The customer pays nothing to stop."], ["we get 52000 and give 50000", "The customer gets Rs. 52,000 and pays Rs. 50,000."],
  ] as const) expect(isTheirMoney(said, claim), claim).toBe(false);
});

test("the right numbers are not enough when the words may be turned round, or say another time", () => {
  const pays = "The customer pays Rs. 50,000 every year for 8 years.";
  for (const [said, claim] of [
    ["you do not have to pay 50000 every year for 8 years", pays], ["you dont pay 50000 for 8 year", pays], ["50000 for 8 years is never needed", pays],
    ["8 साल तक 50000 नहीं देना है", pays], ["8 वर्षं 50000 भरायची गरज नाही", pays], ["8 saal tak 50000 nahi dena hai", pays],
    ["you pay 50000 every year for 8 years", "The customer does not pay Rs. 50,000 every year for 8 years."],
    ["you pay 50000 every month for 8 years", pays], ["हर महीने 50000 भरो 8 साल", pays], ["you pay 50000 every year for 8 years", "The customer pays Rs. 50,000 every month for 8 years."],
  ] as const) expect(isTheirMoney(said, claim), said).toBe(false);
});

test("a line for customers with other terms is left out, and the one for this customer stays", () => {
  const kept = forThisCustomer(PAPER);
  expect(kept).not.toContain("8 years");
  expect(kept).toContain("• 120% of Sum Assured on Maturity divided by Payout Period, if premium paying term is 10 years or 12 years.");
  expect(policySums(kept)).toEqual(sums);
});
test("reads lists that a scan put on one line or broke in the middle", () => {
  const own = "\nPremium Paying Term 12 Years";
  expect(forThisCustomer(`It has a surrender value upon the payment of: 1. first two years' premiums if the premium paying term is 8 years 2. first three years' premiums if the premium paying term is 10 or 12 years${own}`))
    .toBe(`It has a surrender value upon the payment of: 1. […] 2. first three years' premiums if the premium paying term is 10 or 12 years${own}`);
  expect(forThisCustomer(`• The first two years' premiums, if the premium paying\nterm is 8 years; or\n• The first three years' premiums, if the premium paying term is 10 years or 12\nyears${own}`))
    .toBe(`•[…]\n• The first three years' premiums, if the premium paying term is 10 years or 12\nyears${own}`);
});
test("never cuts half a sentence, or a paper that does not give this customer's own term", () => {
  const inline = "It has a value after two years if the premium paying term is 8 years, and after three years if it is longer.";
  expect(forThisCustomer(`${inline}\nPremium Paying Term 12 Years`)).toContain(inline);
  const general = "• Two years' premiums, if the premium paying term is 8 years\n• Three years' premiums, if the premium paying term is 12 years";
  expect(forThisCustomer(general)).toBe(general);
});

import { expect, test } from "vitest";
import { asInIndia, withRupees } from "@/lib/plain-money";

test("writes a policy's figures the way people in India write them", () => {
  for (const [from, to] of [
    ["₹ 500,000.00", "₹5,00,000"], ["Rs. 2,500,000", "Rs. 25,00,000"], ["₹ 48,250.50 a year", "₹48,250.50 a year"], ["₹50,000.00.", "₹50,000."],
    ["₹5,00,000", "₹5,00,000"], ["Rs. 2,000 for 36 months", "Rs. 2,000 for 36 months"], ["35.00% of 1200", "35.00% of 1200"], ["on 12,345.678", "on 12,345.678"],
  ] as const) expect(asInIndia(from)).toBe(to);
});
test("a figure marked as rupees in the paper gets its sign back, once", () => {
  const source = "Sum Assured on Death ₹ 500,000.00. Late by 30 days: Rs. 30.";
  for (const [from, to] of [
    ["They pay 5,00,000 to your family.", "They pay ₹5,00,000 to your family."], ["They pay ₹5,00,000.", "They pay ₹5,00,000."], ["They pay Rs. 5,00,000.", "They pay Rs. 5,00,000."],
    ["परिवार को 5,00,000 रुपये मिलेंगे", "परिवार को 5,00,000 रुपये मिलेंगे"], ["परिवार को 5,00,000 मिलेंगे", "परिवार को ₹5,00,000 मिलेंगे"], ["within 30 days", "within 30 days"], ["policy 4,00,000", "policy 4,00,000"],
  ] as const) expect(withRupees(from, source)).toBe(to);
});

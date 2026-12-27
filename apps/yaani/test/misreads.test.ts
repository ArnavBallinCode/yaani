import { describe, expect, test } from "vitest";
import { misreads } from "@/lib/misreads";

const LAPSE = "If any premium remains unpaid after the grace period of 30 days, the policy will lapse and no benefits would be payable.";
const COVER = "Sum Assured on Death ₹ 500,000.00";

describe("more time than the grace period gives", () => {
  test.each([
    "If you do not pay a premium within 30 days after the grace period, the policy ends.", "You have 30 days after the end of the grace period to pay.",
    "You can still pay up to 30 days past your grace period.", "Pay within 30 days from the expiry of the grace period.", "They wait 1 month after the grace period ends.",
  ])("is caught: %s", (text) => expect(misreads(text, LAPSE)).toBe(true));
  test.each([
    "If you do not pay within the grace period of 30 days, the policy ends.", "If a premium is still unpaid after the 30-day grace period, the policy ends.",
    "You can still pay up to 30 days after the due date.", "If the grace period of 30 days is over and you have not paid, the policy ends.",
  ])("is not seen in: %s", (text) => expect(misreads(text, LAPSE)).toBe(false));
  test("counts only if the line gives no such time itself", () => {
    const revive = "A lapsed policy can be revived within 60 days after the expiry of the grace period.";
    expect(misreads("You can start it again within 60 days after the grace period.", revive)).toBe(false);
    expect(misreads("You can start it again within 90 days after the grace period.", revive)).toBe(true);
  });
});

describe("money paid to somebody who has died", () => {
  test.each([
    "If they pay out because of your death, they give you ₹5,00,000.", "If you die during the policy, you get ₹5,00,000.", "When you die, they will pay you Rs. 5,00,000.",
    "You will receive Rs. 5,00,000 on your death.", "You are covered. In case you pass away, you'll receive ₹5,00,000.",
  ])("is caught: %s", (text) => expect(misreads(text, COVER)).toBe(true));
  test.each([
    "If you die, your family gets ₹5,00,000.", "On your death, they pay your nominee ₹5,00,000.", "If the insured person dies, the family gets ₹5,00,000.",
    // The reader may be the one in the family who gets it.
    "If the insured person dies, you get ₹5,00,000.", "You get ₹48,250.50 a year for 12 years. If you die before that, your family gets ₹5,00,000.",
    "You get the money every year unless you die.", "The sum on death is ₹5,00,000.",
  ])("is not seen in: %s", (text) => expect(misreads(text, COVER)).toBe(false));
});

import { expect, test } from "vitest";
import { negotiationReply } from "@/lib/negotiation";
import { practiceCallText } from "@/lib/practice-call-text";

const offer = { borrowed: 100000, received: 95500.5, instalment: 9333.25, months: 12 };

test.each(["en", "hi", "mr"] as const)("practice answers the three suggested questions from this offer in %s", (lang) => {
  const prompts = practiceCallText[lang].try;
  for (const [ask, amount] of [["fee", "4,499.5"], ["received", "95,500.5"], ["total", "1,11,999"]] as const) {
    const answer = negotiationReply(offer, lang, prompts[ask]);
    expect(answer.asked).toEqual([ask]);
    expect(answer.text).toContain(amount);
  }
});

test("practice never promises a waiver or interprets the amount in a request as a new quote", () => {
  const same = { ...offer, received: offer.borrowed };
  const answer = negotiationReply(same, "en", "Can you waive a ₹9,999 fee?");
  expect(answer.text).toContain("= ₹0.");
  expect(answer.text).toContain("Only the lender");
  expect(answer.text).not.toContain("9,999");
  expect(negotiationReply(offer, "en", "Yes, I understood").text).toBe("");
  expect(negotiationReply(offer, "hi", "माफ करेंगे?").text).toContain("ऋणदाता");
  expect(negotiationReply(offer, "mr", "सवलत द्याल?").text).toContain("कर्जदाता");
});

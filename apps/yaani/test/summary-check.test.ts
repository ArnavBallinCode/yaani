import { describe, expect, it } from "vitest";
import { gradeChoice, summaryCheck } from "../lib/summary-check";
import { SUMMARY_LANGS, type SummaryPoint } from "../lib/summary-view";

const line = (text: string) => ({ title: "", text, signature: "fixture" });
const point = (quote: string, en: string, hi: string, mr: string): SummaryPoint => ({
  quote, lines: { en: line(en), hi: line(hi), mr: line(mr) },
});
const refund = point("All payments are non-refundable.", "You cannot get your money back.", "पैसे वापस नहीं मिलेंगे।", "पैसे परत मिळणार नाहीत.");
const renewal = point("Your plan renews automatically.", "Your plan will renew.", "प्लान रिन्यू होगा।", "प्लॅन रिन्यू होईल.");

describe("local page check", () => {
  it.each(SUMMARY_LANGS)("offers two real lines and a new retry scenario in %s", (lang) => {
    const check = summaryCheck([refund, renewal], lang)!;
    expect(check.target.quote).toBe(refund.quote);
    expect(check.target.text).toBe(refund.lines[lang]!.text);
    expect(check.other.quote).toBe(renewal.quote);
    expect(check.other.text).toBe(renewal.lines[lang]!.text);
    expect(check.situations[0]).not.toBe(check.situations[1]);
    if (lang !== "en") expect(check.situations.every((text) => /[अ-ह]/.test(text))).toBe(true);
  });

  it("requires two distinct supported points with translations", () => {
    expect(summaryCheck([refund], "en")).toBeNull();
    expect(summaryCheck([refund, refund], "en")).toBeNull();
    expect(summaryCheck([refund, { ...renewal, lines: { ...renewal.lines, hi: null } }], "hi")).toBeNull();
    expect(summaryCheck([refund, { ...renewal, quote: "An unrelated sentence." }], "en")).toBeNull();
    expect(summaryCheck([refund, { ...renewal, quote: "Renewals cannot be refunded." }], "en")).toBeNull();
    expect(summaryCheck([refund, { ...renewal, lines: { ...renewal.lines, mr: refund.lines.mr } }], "mr")).toBeNull();
  });

  it("avoids overlapping scenarios even when there are more than two points", () => {
    const cancel = point("Cancel before expiry.", "You can cancel before expiry.", "", "");
    const returns = point("We return your money only on request.", "Ask for a refund.", "", "");
    expect(summaryCheck([renewal, cancel], "en")).toBeNull();
    expect(summaryCheck([refund, returns, renewal], "en")?.target.quote).toBe(renewal.quote);
    expect(summaryCheck([refund, returns, renewal, cancel], "en")).toBeNull();
  });

  it("can pair a fee with a non-numeric term without calculating a new amount", () => {
    const fee = point("A late fee of ₹500 applies.", "You pay a late fee of ₹500.", "", "");
    expect(summaryCheck([fee, refund], "en")?.target.quote).toBe(fee.quote);
  });

  it("accepts only a whole choice, including Devanagari digits", () => {
    for (const answer of ["", "yes", "I understood", "हाँ", "हो", "1 yes", "1 or 2", "1?", "₹1", "1.0", "11", "१ २", " ".repeat(1000) + "1"]) {
      expect(gradeChoice(answer, 1)).toBe("unclear");
    }
    expect(gradeChoice(" १ ", 1)).toBe("correct");
    expect(gradeChoice("२", 1)).toBe("wrong");
    expect(gradeChoice("2", 2)).toBe("correct");
    expect(gradeChoice("1", 2)).toBe("wrong");
  });
});

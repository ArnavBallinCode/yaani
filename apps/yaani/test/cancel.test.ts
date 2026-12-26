import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { calendarFile, cancelWindows, daysLeft, lastSafeDay } from "@/lib/cancel";
import { cancelText, leftText, longDate } from "@/lib/cancel-text";

const found = (text: string) => cancelWindows(text).map(({ days, counts, isWorking }) => [days, counts, isWorking]);

test("finds the period in both sample agreements, with the exact line", () => {
  const loan = publicDocs["udaan-loan-v1"].terms;
  expect(cancelWindows(loan)).toEqual([{ quote: "The borrower may cancel within 5 days of receiving the money by returning the principal with interest for the days used.", days: 5, counts: "after", isWorking: false }]);
  const gym = publicDocs["dumroo-gym-v1"].terms;
  expect(found(gym)).toEqual([[30, "before", false]]);
  for (const terms of [loan, gym]) for (const { quote } of cancelWindows(terms)) expect(terms).toContain(quote);
});

test.each([
  ["You may cancel this policy within thirty (30) days of receiving it.", [30, "after", false]],
  ["Within 14 days of delivery, you can return the item.", [14, "after", false]],
  ["The policy has a free-look period of 30 days.", [30, "after", false]],
  ["A 3-day cooling-off period applies.", [3, "after", false]],
  ["Your 7-day free trial starts today.", [7, "after", false]],
  ["You can cancel within 3 working days.", [3, "after", true]],
  ["To stop the renewal, give 30 days' notice before the term ends.", [30, "before", false]],
  ["The plan renews every year unless you cancel at least\n15 days before the renewal date.", [15, "before", false]],
  ["आप पैसे मिलने के 5 दिनों के भीतर लोन रद्द कर सकते हैं, कोई शुल्क नहीं।", [5, "after", false]],
  ["आप ५ दिनों के अंदर लोन रद्द कर सकते हैं।", [5, "after", false]],
  ["नवीनीकरण से कम से कम 30 दिन पहले सदस्यता रद्द करें।", [30, "before", false]],
  ["पैसे मिळाल्यापासून 5 दिवसांच्या आत कर्ज रद्द करता येईल.", [5, "after", false]],
  ["मुदत संपण्याच्या किमान 30 दिवस आधी सदस्यत्व रद्द करा.", [30, "before", false]],
])("reads %s", (line, expected) => expect(found(line)).toEqual([expected]));

test.each([
  "You cannot cancel within 30 days of joining.",
  "If you cancel, the refund is paid within 7 days.",
  "We may cancel your account within 5 days of a missed payment.",
  "The lender can terminate the loan within 10 days of default.",
  "Pay within 5 days of the due date.",
  "Cancel within thirty (15) days of joining.",
  "30 दिनों के भीतर सदस्यता रद्द नहीं कर सकते।",
  "30 दिवसांच्या आत सदस्यत्व रद्द करता येणार नाही.",
  "A member who cancels before the minimum term ends must pay 50% of the fees.",
  "",
])("does not promise a way out for: %s", (line) => expect(cancelWindows(line)).toEqual([]));

test("the last safe day uses the strictest count", () => {
  expect(lastSafeDay({ days: 5, counts: "after" }, "2026-12-26")).toBe("2026-12-30");
  expect(lastSafeDay({ days: 1, counts: "after" }, "2026-12-26")).toBe("2026-12-26");
  expect(lastSafeDay({ days: 30, counts: "after" }, "2028-02-01")).toBe("2028-03-01");
  expect(lastSafeDay({ days: 30, counts: "before" }, "2027-01-31")).toBe("2026-12-31");
});

test("a date that doesn't exist or can't be meant is refused", () => {
  for (const date of ["", "2026-02-31", "0002-01-01", "tomorrow"]) expect(lastSafeDay({ days: 5, counts: "after" }, date)).toBeNull();
});

test("counts the days left, down to today and past it", () => {
  expect(daysLeft("2027-01-02", "2026-12-30")).toBe(3);
  expect(daysLeft("2026-12-30", "2026-12-30")).toBe(0);
  expect(daysLeft("2026-12-29", "2026-12-30")).toBe(-1);
});

test("the calendar file is an all-day event with a reminder the morning before", () => {
  const file = calendarFile("2026-12-31", "रद्द करने का आख़िरी सुरक्षित दिन, आज ही करें; लिखकर", { id: "abc", now: new Date("2026-12-26T06:00:00Z") });
  expect(file).toContain("DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101\r\n");
  expect(file).toContain("TRIGGER:-PT15H\r\n");
  expect(file).toContain("DTSTAMP:20261226T060000Z\r\n");
  expect(file.replaceAll("\r\n ", "")).toContain("SUMMARY:रद्द करने का आख़िरी सुरक्षित दिन\\, आज ही करें\\; लिखकर\r\n");
  for (const line of file.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
});

test("says how long is left in all three languages, and never shows an unfilled blank", () => {
  expect([3, 1, 0, -1].map((left) => leftText("en", left))).toEqual(["3 days left", "1 day left", "Today is the last safe day", "The last safe day has passed"]);
  for (const lang of ["en", "hi", "mr"] as const) {
    for (const left of [3, 1, 0, -1]) expect(leftText(lang, left)).not.toMatch(/[{}]/);
    expect(Object.keys(cancelText[lang])).toEqual(Object.keys(cancelText.en));
    for (const key of ["by", "pastSub"] as const) expect(cancelText[lang][key]).toContain("{date}");
    expect(cancelText[lang].message).toContain("{quote}");
    expect(longDate(lang, "2026-12-30")).toMatch(/30.*2026/);
  }
  expect(longDate("en", "2026-12-30")).toContain("Wednesday");
});

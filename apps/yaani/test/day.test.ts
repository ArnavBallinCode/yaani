import { expect, test } from "vitest";
import { addYears, dayIn, dayText, isBareDay, isDay, timeTo, yearsSince } from "@/lib/day";

test("finds a date however people write it or say it", () => {
  for (const [text, lang, day] of [
    ["It started on 28 March 2015", "en", "2015-03-28"], ["28th Mar, 2015", "en", "2015-03-28"], ["March 28, 2015", "en", "2015-03-28"],
    ["28/03/2015", "en", "2015-03-28"], ["28-3-2015 se shuru", "en", "2015-03-28"], ["28.03.2015", "en", "2015-03-28"], ["2015-03-28", "en", "2015-03-28"],
    // India writes the day first. Where that is impossible, it was the month.
    ["04/03/2015", "en", "2015-03-04"], ["03/28/2015", "en", "2015-03-28"],
    ["28 मार्च 2015 को शुरू हुई थी", "hi", "2015-03-28"], ["२८ मार्च २०१५", "mr", "2015-03-28"], ["अट्ठाईस मार्च दो हज़ार पंद्रह", "hi", "2015-03-28"],
    ["5 फ़रवरी 2016", "hi", "2016-02-05"], ["5 सितम्बर 2016", "hi", "2016-09-05"], ["5 ऑगस्ट 2016 ला सुरू झाली", "mr", "2016-08-05"], ["7 मे 2016", "mr", "2016-05-07"],
    // People often remember only the month or the year.
    ["march 2015 se chalu hai", "en", "2015-03"], ["मार्च 2015 में ली थी", "hi", "2015-03"], ["2015 में ली थी", "hi", "2015"], ["it started in 2015", "en", "2015"],
  ] as const) expect(dayIn(text, lang), text).toBe(day);
});
test("does not take money, a number of years or an impossible day for a date", () => {
  for (const [text, lang] of [["₹2015 a year", "en"], ["2015 rupees", "en"], ["after 12 years", "en"], ["5 साल बाद", "hi"], ["31 February 2015", "en"], ["1,20,150", "en"], ["12015", "en"], ["", "en"]] as const) expect(dayIn(text, lang), text).toBeNull();
});
test("knows when somebody has said a date and nothing else", () => {
  for (const [text, lang] of [["28 March 2015", "en"], ["28 मार्च 2015।", "hi"], ["on 28/03/2015", "en"], ["2015", "en"], ["28 मार्च 2015 को", "hi"], ["28 मार्च 2015 ला", "mr"]] as const) expect(isBareDay(text, lang), text).toBe(true);
  for (const [text, lang] of [["How much do I get on 28 March 2028?", "en"], ["20 दिसंबर 2026 को पॉलिसी मिली", "hi"], ["When do I pay?", "en"]] as const) expect(isBareDay(text, lang), text).toBe(false);
});
test("adds years and keeps what is not known unknown", () => {
  expect(addYears("2015-03-28", 13)).toBe("2028-03-28");
  expect(addYears("2015-03", 13)).toBe("2028-03");
  expect(addYears("2015", 13)).toBe("2028");
  // 29 February comes only in a leap year.
  expect(addYears("2016-02-29", 13)).toBe("2029-02-28");
  expect(addYears("2016-02-29", 12)).toBe("2028-02-29");
});
test("says a date with its month in words, so that a wrong reading shows", () => {
  expect(dayText("2015-03-04", "en")).toBe("4 March 2015");
  expect(dayText("2015-03-04", "hi")).toBe("4 मार्च 2015");
  expect(dayText("2015-03", "en")).toBe("March 2015");
  for (const lang of ["en", "hi", "mr"] as const) expect(dayText("2015", lang)).toBe("2015");
});
test("counts the time from today, and the years that have passed", () => {
  expect(timeTo("2028-03-28", "2026-12-27")).toEqual({ years: 1, months: 3 });
  expect(timeTo("2028-03-26", "2026-12-27")).toEqual({ years: 1, months: 2 });
  expect(timeTo("2028-03", "2026-12-27")).toEqual({ years: 1, months: 3 });
  // Past, today, under a month, or only a year: there is nothing safe to say.
  for (const day of ["2026-03-28", "2026-12-27", "2027-01-20", "2028"]) expect(timeTo(day, "2026-12-27"), day).toBeNull();
  expect([yearsSince("2015-03-28", "2026-12-27"), yearsSince("2015-12-28", "2026-12-27"), yearsSince("2027-01-01", "2026-12-27")]).toEqual([11, 10, -1]);
});
test("refuses anything that is not a date", () => {
  for (const day of ["2015-03-28", "2015-03", "2015"]) expect(isDay(day), day).toBe(true);
  for (const day of ["2015-02-30", "2015-13", "0015", "28-03-2015", "", null, 2015, "2015-03-28T00:00"]) expect(isDay(day), String(day)).toBe(false);
});

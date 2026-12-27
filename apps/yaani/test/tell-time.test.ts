import { publicDocs } from "@yaani/core";
import { expect, test } from "vitest";
import { askPage } from "@/lib/ask";
import { saysTotal } from "@/lib/policy-sums";
import type { Sarvam } from "@/lib/sarvam";
import type { Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { saysTime } from "@/lib/spoken-time";
import { replyToTime } from "@/lib/tell-time";

/** A made-up policy and the made-up sample loan. */
const POLICY = "Annual Survival Benefit ₹ 48,250.50\nAnnualised Premium ₹ 50,000.00\nPremium Paying Term 12 Years\nPayout Period Last 12 years of policy term\nPremium Paying Frequency Annual";
const LOAN = publicDocs["udaan-loan-v1"].terms;
const at = (start: string | null) => ({ today: "2026-12-27", start });
const text = (words: string, start: string | null, { paper = POLICY, lang = "en" }: { paper?: string; lang?: "en" | "hi" | "mr" } = {}) => replyToTime(paper, words, lang, at(start))?.line?.text;

test("knows a time from an amount", () => {
  for (const [words, lang] of [["तो 2031 तक भरना पड़ेगा पैसा।", "hi"], ["दो हज़ार इकतीस तक", "hi"], ["२०३१ पर्यंत", "mr"], ["till January 2028", "en"], ["12 साल", "hi"], ["18 months", "en"]] as const) expect(saysTime(words, lang), words).toBe(true);
  for (const [words, lang] of [["12 lakh", "en"], ["1200000", "en"], ["2031 रुपये", "hi"], ["1 लाख हर साल 12 साल तक", "hi"], ["How much after 5 years?", "en"], ["5 साल बाद कितना मिलेगा", "hi"], ["I understood", "en"]] as const) expect(saysTime(words, lang), words).toBe(false);
});
test("a right total still passes with the year beside it, and a year is never a total", () => {
  expect(saysTotal("6 lakh by 2031", "en", 50_000, 6_00_000)).toBe(true);
  expect(saysTotal("5 lakh by 2031", "en", 50_000, 6_00_000)).toBe(false);
  expect(saysTotal("2031", "en", 50_000, 6_00_000)).toBe(false);
});
test("checks a year against the last payment, then asks for the total without giving it away", () => {
  expect(text("till 2031", "2020-03-28")).toBe("Yes. The last payment is around 28 March 2031. Now tell me the whole amount in rupees.");
  expect(text("till 2032", "2020-03-28")).toBe("Not quite. The last payment is around 28 March 2031. Now tell me the whole amount in rupees.");
  expect(text("तो 2031 तक भरना पड़ेगा पैसा।", "2020-03-28", { lang: "hi" })).toBe("हाँ। आख़िरी बार 28 मार्च 2031 के आस-पास भरना है। अब पूरी रक़म रुपयों में बताइए।");
  expect(text("till June 2031", "2020-03-28")).toMatch(/^Not quite\./);
  for (const start of [null, "2020-03-28"]) for (const words of ["till 2031", "12 years", "8 years"]) expect(text(words, start)).not.toMatch(/6,00,000|50,000/);
});
test("without the start it asks for it, and takes the date that is then said", () => {
  expect(text("till 2031", null)).toBe("You pay for 12 years. Tell me the date the policy started, and I'll check that.");
  const told = replyToTime(POLICY, "28 March 2020", "en", at(null))!;
  expect(told.start).toBe("2020-03-28");
  expect(told.line!.text).toBe("The policy started: 28 March 2020. The last payment is around 28 March 2031. Now tell me the whole amount in rupees.");
  expect(replyToTime(POLICY, "it started in 2020", "en", at("2019-01-01"))).toMatchObject({ start: "2020" });
  // Beside "till", or still to come, it is not the start.
  expect(replyToTime(POLICY, "2026 तक", "hi", at(null))!.start).toBeUndefined();
  expect(replyToTime(POLICY, "2031", "en", at(null))!.start).toBeUndefined();
});
test("the paper's own start wins", () => {
  expect(text("till 2031", "2015-01-01", { paper: `Policy Commencement Date 28/03/2020\nPolicy Term 24 Years\n${POLICY}` })).toMatch(/^Yes\./);
});
test("checks how long they pay", () => {
  expect(text("12 years", null)).toBe("Yes. You pay for 12 years. Now tell me the whole amount in rupees.");
  expect(text("8 साल", null, { lang: "hi" })).toBe("नहीं। आपको 12 साल तक भरना है। अब पूरी रक़म रुपयों में बताइए।");
});
test("does the same for a loan, in months", () => {
  const loan = { paper: LOAN };
  expect(text("till January 2028", "2026-08-05", loan)).toBe("Yes. The last instalment is around 5 January 2028. That is 1 year from now. Now tell me the whole amount in rupees.");
  expect(text("till 2029", "2026-08-05", loan)).toMatch(/^Not quite\. The last instalment is around 5 January 2028\./);
  expect(text("18 months", null, loan)).toBe("Yes. You pay for 18 months. Now tell me the whole amount in rupees.");
  expect(text("1 year", null, loan)).toMatch(/^No\. You pay for 18 months\./);
  expect(text("till 2028", null, loan)).toContain("Tell me the date of the first instalment");
  // A year alone can't give the month.
  expect(text("till 2028", "2026", loan)).toContain("Tell me the date of the first instalment");
});
test("the page gets this without any model, and only for a paper that adds up", async () => {
  const sarvam = new Proxy({}, { get: () => { throw new Error("not needed"); } }) as Sarvam;
  const deps = { db: memoryStore(), sarvam, now: () => Date.parse("2026-12-27T06:00:00Z") } satisfies Deps;
  const input = { text: POLICY, lang: "en", question: "till 2031", start: "2020-03-28", telling: true };
  expect(await askPage(deps, input)).toMatchObject({ outcome: "answered", quotes: ["Premium Paying Term 12 Years"], line: { signature: expect.any(String) } });
  for (const bad of [{ text: "A gym." }, { question: "hello" }]) await expect(askPage(deps, { ...input, ...bad })).rejects.toMatchObject({ code: "bad_request" });
});

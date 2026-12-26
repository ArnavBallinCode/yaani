import { expect, test } from "vitest";
import { priceLoan } from "@/lib/loan";
import { loanReport, reportText, type ReportData } from "@/lib/loan-report";
import { loanText } from "@/lib/loan-text";
import { SUMMARY_LANGS, type SummaryLang } from "@/lib/summary-view";

const entered = { borrowed: 100_000, received: 95_500, instalment: 9_333, months: 12, told: 12, listed: 2_500 };
const line = "  1. Loan amount: ₹1,00,000  ";

function data(lang: SummaryLang, fields: ReportData["entered"] = entered): ReportData {
  const priced = priceLoan({ ...fields, lang });
  if ("problem" in priced) throw Error(priced.problem);
  return { lang, entered: fields, priced, letter: loanText[lang].letter.send, isSample: false, sources: { borrowed: line } };
}

test.each(SUMMARY_LANGS)("the %s report retains the source, checked costs, letter and local follow-up", (lang) => {
  const input = data(lang);
  const report = loanReport(input, { status: "waiting", date: "2027-01-01" });
  const t = reportText[lang];
  for (const field of Object.values(loanText[lang].fields)) expect(report).toContain(field[0]);
  for (const text of [line, t.manual, "₹1,11,996", "₹16,496", "₹2,000", "30.5%", input.letter, t.options.waiting, "2027-01-01"]) {
    expect(report).toContain(text);
  }
  for (const item of input.priced.lines) expect(report).not.toContain(item.signature);
});

test("edited figures keep paise and lose stale sources, blanks differ from zero", () => {
  const report = loanReport(data("en", { ...entered, borrowed: 100_001.25, told: null, listed: 0 }));
  expect(report).not.toContain(line);
  expect(report).toContain("₹1,00,001.25 (Entered manually)");
  expect(report).toContain("Not provided");
  expect(report).toContain("₹0 (Entered manually)");
  expect(report).not.toContain(reportText.en.follow);
});

test("a fictional sample cannot appear to come from a person's document", () => {
  const report = loanReport({ ...data("en"), isSample: true });
  expect(report).toContain(loanText.en.sampleNote);
  expect(report).not.toContain(line);
  expect(report).not.toContain(reportText.en.manual);
});

test("exports only the matching line if given a larger excerpt", () => {
  const report = loanReport({ ...data("en"), sources: { borrowed: `Unrelated private text\n${line}\nMore private text` } });
  expect(report).toContain(line);
  expect(report).not.toContain("private text");
});

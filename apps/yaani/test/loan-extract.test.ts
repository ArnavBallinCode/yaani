import { publicDocs } from "@yaani/core";
import { expect, test } from "vitest";
import { extractLoan } from "@/lib/loan-extract";

test("quotes Udaan's full lines and keeps the fee and repayment total out of the inputs", () => {
  const { terms } = publicDocs["udaan-loan-v1"];
  const lines = terms.split("\n");
  expect(extractLoan(terms)).toEqual({
    borrowed: { value: 80000, line: lines[0] },
    received: { value: 76400, line: lines[1] },
    months: { value: 18, line: lines[3] },
    instalment: { value: 5258, line: lines[3] },
  });
});

test("keeps spacing and label spelling exactly as printed", () => {
  const lines = ["  Sanctioned Loan Amount:\tINR 1,20,000.00  ", "Net disbursed amount | ₹115,500", "Monthly installment (EMI) Rs. 5,999.50", "Loan tenure: 24 months"];
  expect(extractLoan(lines.join("\r\n"))).toEqual({
    borrowed: { value: 120000, line: lines[0] },
    received: { value: 115500, line: lines[1] },
    instalment: { value: 5999.5, line: lines[2] },
    months: { value: 24, line: lines[3] },
  });
});

test.each([
  ["ऋण की राशि: ₹८०,०००", "खाते में जमा राशि: ७६,४०० रुपये", "मासिक किस्त: रु. ५,२५८", "अवधि: १८ महीने"],
  ["कर्जाची रक्कम: ८००००", "खात्यात जमा झालेली रक्कम: ₹७६४००", "मासिक हप्ता: ५२५८", "एकूण हप्ते: १८"],
])("reads regional labels and preserves original digits in %s", (borrowed, received, instalment, months) => {
  expect(extractLoan([borrowed, received, instalment, months].join("\n"))).toEqual({
    borrowed: { value: 80000, line: borrowed }, received: { value: 76400, line: received },
    instalment: { value: 5258, line: instalment }, months: { value: 18, line: months },
  });
});

test.each(["18 EMIs of ₹5,258 each", "EMI: Rs 5258 for 18 months"])("reads the two roles in %s", (line) => {
  expect(extractLoan(line)).toEqual({ months: { value: 18, line }, instalment: { value: 5258, line } });
});

test("keeps the first agreeing quote and drops each conflicting field regardless of order", () => {
  const same = "Loan amount: ₹80,000\nSanctioned amount: 80000";
  const conflict = "EMI: 5258\nMonthly instalment: 5500\nEMI: 5258\nNumber of EMIs: 24\nTerm: 18 months";
  for (const text of [same + "\n" + conflict, conflict + "\n" + same]) {
    expect(extractLoan(text)).toEqual({ borrowed: { value: 80000, line: "Loan amount: ₹80,000" } });
  }
});

test("does not infer receipts or optional fields from charges and interest", () => {
  expect(extractLoan("Loan amount: ₹80,000\nProcessing fee: 3600\nKFS fees: ₹2500\nRate: 12%\nAPR 28.3%")).toEqual({
    borrowed: { value: 80000, line: "Loan amount: ₹80,000" },
  });
  expect(extractLoan(publicDocs["dumroo-gym-v1"].terms)).toEqual({});
});

test.each([
  "Loan amount: up to ₹90,000", "If approved, the borrower will receive Rs. 76,400 in their bank account.",
  "Net disbursed: ₹76,400 or ₹71,000", "EMI: ₹5258 subject to approval", "EMI: 5000–6000",
  "Late EMI charge: ₹500", "EMI: 12%", "Loan amount: ₹50,000 plus taxes", "Loan amount: 3 lakh",
  "18 monthly instalments of ₹500 each, a total of ₹10,000.", "Term: 2 years", "Tenure: 12",
  "Number of EMIs: 12.5", "Term: 481 months", "Tenure: 0 months", "EMI: -500",
  "Loan amount: 50,00", "EMI: ₹0", "EMI: 1000000001", "EMI: 1,234,56,789",
  "EMI: 5 000", "EMI: 5,258.111", "EMI: 5.25.8", "EMI: 5e3", "EMI: ₹5O00", "EMI:\n5000",
])("leaves unsupported or ambiguous text blank — %s", (line) => {
  expect(extractLoan(line)).toEqual({});
});

test("validates grouped numbers before removing punctuation", () => {
  const line = "Loan amount sanctioned: Rs. 1,23,45,678.90";
  expect(extractLoan(line)).toEqual({ borrowed: { value: 12345678.9, line } });
  expect(extractLoan("No. of EMIs: 36").months?.value).toBe(36);
});

test.each(["481 EMIs of ₹200", "EMI: 0 for 24 months"])("drops both parts of an invalid schedule — %s", (line) => {
  expect(extractLoan(line)).toEqual({});
});

test("reads the unit that a Key Facts Statement puts after a label, and its word for an instalment", () => {
  const lines = ["Sanctioned Loan amount (in Rupees) 80,000", "Net disbursed amount (in Rs.): 76,400", "Number of EPIs: 18", "EPI (₹): 5,258"];
  expect(extractLoan(lines.join("\n"))).toEqual({
    borrowed: { value: 80000, line: lines[0] }, received: { value: 76400, line: lines[1] }, months: { value: 18, line: lines[2] }, instalment: { value: 5258, line: lines[3] },
  });
  expect(extractLoan("Loan amount (in lakhs): 80")).toEqual({});
});

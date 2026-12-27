// Suggestions only. Match whole lines so a limit, alternative or condition cannot
// silently become a fixed amount. Keep the original line for the person to check.
const fields = ["borrowed", "received", "months", "instalment"] as const;
type Field = (typeof fields)[number];
type Suggestions = Partial<Record<Field, { value: number; line: string }>>;

// Plain digits or correctly grouped Indian or international rupees, with optional paise.
const digits = /(?:[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d?(?:,\d{2})+,\d{3}|[1-9]\d*|0)(?:\.\d{1,2})?/;
const rupees = String.raw`(?:(?:₹|rs\.?|inr|रु\.?) ?)?${digits.source}(?: ?(?:rupees|रुपये|/-))?`;
const count = String.raw`[1-9]\d{0,2}`;
/** A Key Facts Statement puts the unit after the label. */
const separator = String.raw`(?: \((?:in )?(?:rupees|rs\.?|inr|₹)\))?(?: ?[:=|] ?| is | )`;
const whole = (pattern: string) => new RegExp(`^(?:${pattern})[.।]?$`, "i");
const amount = (field: Field, label: RegExp, suffix = "") =>
  whole(`(?:${label.source})${separator}(?<${field}>${rupees})${suffix}`);

const patterns = [
  amount("borrowed", /(?:the )?(?:sanctioned )?loan amount(?: sanctioned)?|sanctioned amount|principal amount|loan sanctioned|(?:ऋण|लोन) की (?:राशि|रकम)|स्वीकृत ऋण राशि|(?:मंजूर )?कर्जाची रक्कम/),
  amount("received", /(?:net )?amount (?:received|credited)|net disbursement(?: amount)?|net (?:amount )?disbursed|net disbursed amount|net amount credited to (?:your )?bank account|amount reaching the bank|खाते में जमा राशि|प्राप्त राशि|खात्यात जमा (?:झालेली )?रक्कम|मिळालेली रक्कम/),
  amount("instalment", /(?:monthly )?e[mp]i(?: amount)?|(?:equated )?monthly install?ment(?: \(emi\))?|मासिक (?:किस्त|किश्त|हप्ता|ईएमआई)/, "(?: per month)?"),
  whole(String.raw`(?:(?:number|no\.?) of (?:e[mp]is|(?:monthly )?install?ments)|(?:loan )?(?:tenure|term) \(months\)|कुल किस्तें|किस्तों की संख्या|एकूण हप्ते|हप्त्यांची संख्या)${separator}(?<months>${count})`),
  whole(String.raw`(?:loan )?(?:tenure|term|duration|अवधि|ऋण अवधि|कर्जाचा कालावधी|कालावधी)${separator}(?<months>${count}) (?:months?|monthly install?ments|महीने|महिने)`),

  // A statement of receipt can follow the deduction on the same line. Never
  // subtract the fee ourselves or treat it as a declaration of all KFS fees.
  whole(String.raw`(?:a processing fee of ${rupees}, which is not refundable, will be deducted from the sanctioned amount before payment\. )?(?:the borrower|you) will receive (?<received>${rupees})(?: in (?:their|your) bank account)?`),
  whole(String.raw`(?:the loan is repayable in )?(?<months>${count}) (?:(?:equated )?monthly install?ments|emis) of (?<instalment>${rupees})(?: each)?(?:, a total of (?<total>${rupees}))?`),
  whole(String.raw`(?:monthly emi|emi|monthly install?ment)${separator}(?<instalment>${rupees}) for (?<months>${count}) months`),
];

// Only the digits inside a validated capture count. The period in "Rs." is punctuation.
const valueOf = (text: string) => Number(digits.exec(text)?.[0].replaceAll(",", ""));
const paise = (text: string) => Math.round(valueOf(text) * 100);

function readLine(line: string): Suggestions {
  const plain = line.trim().replace(/\s+/g, " ").replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
    .replace(/^\d+[.)] /, "").replace(/^(?:loan amount|processing fee|repayment)\. /i, "");
  for (const pattern of patterns) {
    const match = pattern.exec(plain)?.groups;
    if (!match) continue;
    if (match.total && match.months && match.instalment && paise(match.instalment) * Number(match.months) !== paise(match.total)) return {};

    const row: Suggestions = {};
    for (const field of fields) {
      const raw = match[field];
      if (!raw) continue;
      const value = valueOf(raw);
      if (!Number.isFinite(value) || value <= 0 || value > (field === "months" ? 480 : 1e9)) return {};
      row[field] = { value, line };
    }
    return row;
  }
  return {};
}

export function extractLoan(text: string): Suggestions {
  const found: Suggestions = {};
  const conflicts = new Set<Field>();
  for (const line of text.split(/\r\n?|\n/)) {
    const row = readLine(line);
    for (const field of fields) {
      const entry = row[field];
      if (!entry) continue;
      if (found[field] && found[field].value !== entry.value) conflicts.add(field);
      found[field] ??= entry;
    }
  }
  for (const field of conflicts) delete found[field];
  return found;
}

import { readAmounts } from "@yaani/core";
import type { ReportData } from "./loan-report";
import type { SummaryLang } from "./summary-view";

const digits = /^(?:\d+|[1-9]\d{0,2}(?:,\d{3})+|[1-9]\d?(?:,\d{2})+,\d{3})(?:\.\d+)?$/;

/** Keep digit grouping strict without losing expressions such as "1 lakh". */
export function readLoanInput(text: string, lang: SummaryLang, field: keyof ReportData["entered"]): number | null {
  const money = field !== "told" && field !== "months";
  let plain = text.trim().replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966));
  if (money) plain = plain.replace(/^(?:₹|rs\.?|inr|रु\.?)\s*/i, "").replace(/\s*(?:rupees?|रुपये)$/i, "");
  if (field === "told") plain = plain.replace(/\s*%$/, "");
  let value: number;
  if (digits.test(plain)) {
    // Check before conversion, which can round away a long fractional tail.
    if (money && /\.\d{2}\d*[1-9]/.test(plain)) return null;
    value = Number(plain.replaceAll(",", ""));
  } else {
    // Never let the spoken-number reader reinterpret malformed digit strings.
    if (!/\p{L}/u.test(plain) || /\d\s+\d|[,₹%]/.test(plain)) return null;
    const [only, ...others] = readAmounts(plain, lang);
    if (!only || others.length || only.unreadable || only.text !== plain) return null;
    value = only.value;
  }
  if (!Number.isFinite(value) || (money && Math.round(value * 100) / 100 !== value)) return null;
  return value;
}

import { readAmounts } from "@yaani/core";

/** The first digit of each script, so that ৯ and 9 count as the same. */
const ZEROS = [0x0660, 0x06f0, 0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0c66, 0x0ce6, 0x0d66];
export const plainDigits = (text: string) => text.replace(/\p{Nd}/gu, (digit) => {
  const code = digit.codePointAt(0)!;
  const zero = ZEROS.find((first) => code >= first && code < first + 10);
  return zero === undefined ? digit : String(code - zero);
});

const normal = (text: string) => plainDigits(text).replaceAll("٬", ",").replaceAll("٫", ".").replaceAll("٪", "%");
const decimal = (digits: string) => digits.replaceAll(",", "").replace(/^0+(?=\d)/, "").replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
const numbersIn = (text: string) => (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map(decimal).sort();

/** Each field keeps its own figures. Word order and digit script can change.
 * Keep the digits as strings so that rounding cannot hide a changed amount. */
export function sameDigits(said: string, english: string): boolean {
  const original = normal(english);
  const translated = normal(said);
  // A decimal digit from an unknown script must not vanish from both lists.
  if (/(?![0-9])\p{Nd}/u.test(original + translated)) return false;
  const source = numbersIn(original);
  const found = numbersIn(translated);
  return found.length === source.length && found.every((number, i) => source[i] === number);
}

/** In these languages we cannot read amounts written as words. Reject those
 * sources, and check explicit currency and percent signs against their own
 * numbers even if both kinds occur in the same sentence. */
export function digitsHold(said: string, english: string): boolean {
  if (!sameDigits(said, english)) return false;
  const amounts = readAmounts(english, "en");
  const source = numbersIn(normal(english));
  if (amounts.some(({ value, unit, unreadable }) => (unit === "INR" || unit === "percent") &&
    (unreadable || !source.includes(String(value))))) return false;
  const seen = normal(said);
  const marked = [...seen.matchAll(/₹\s*(\d[\d,]*(?:\.\d+)?)|(\d[\d,]*(?:\.\d+)?)\s*%/g)];
  if (marked.length !== (seen.match(/[₹%]/g)?.length ?? 0)) return false;
  for (const [, rupees, rate] of marked) {
    const unit = rupees === undefined ? "percent" : "INR";
    const digits = decimal(rupees ?? rate!);
    const i = amounts.findIndex(a => a.unit === unit && String(a.value) === digits);
    if (i === -1) return false;
    amounts.splice(i, 1);
  }
  return true;
}

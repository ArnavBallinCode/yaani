// Dates as people remember them: the full day, only the month, or only the year. What is not known stays unknown. Safe for the browser.
import { readAmounts } from "@yaani/core";
import type { SummaryLang } from "./summary-view";

/** "2015-03-28", "2015-03" or "2015". */
export type Day = string;

const MONTHS = [
  "jan(?:uary)?|janvari|जनवरी|जानेवारी", "feb(?:ruary)?|farvari|फरवरी|फेब्रुवारी", "mar(?:ch)?|मार्च", "apr(?:il)?|अप्रैल|एप्रिल", "may|मई|मे", "june?|जून", "july?|julai|जुलाई|जुलै",
  "aug(?:ust)?|agast|अगस्त|ऑगस्ट", "sept?(?:ember)?|sitambar|सितंबर|सप्टेंबर", "oct(?:ober)?|aktubar|अक्टूबर|अक्तूबर|ऑक्टोबर", "nov(?:ember)?|navambar|नवंबर|नोव्हेंबर", "dec(?:ember)?|disambar|दिसंबर|डिसेंबर",
];
const YEAR = String.raw`(?<year>(?:19[5-9]|20[0-6])\d)(?!\d)`;
const MONTH = String.raw`(?<![\p{L}\p{M}])(?<name>${MONTHS.join("|")})(?![\p{L}\p{M}])\.?`;
const DATE = String.raw`(?<!\d)(?<date>\d{1,2})(?:st|nd|rd|th)?`;
/** The fullest reading first. India writes the day before the month. */
const SHAPES = [
  String.raw`(?<!\d)${YEAR}-(?<month>\d{1,2})-(?<date>\d{1,2})(?!\d)`,
  String.raw`${DATE}[/.-](?<month>\d{1,2})[/.-]${YEAR}`,
  String.raw`${DATE}[\s,.-]*(?:of\s+)?${MONTH}[\s,.'-]*${YEAR}`,
  String.raw`${MONTH}\s*${DATE}[\s,]+${YEAR}`,
  String.raw`${MONTH}[\s,.'-]*${YEAR}`,
  String.raw`(?<![\d,.])${YEAR}(?![,.]\d)`,
].map((shape) => new RegExp(shape, "iu"));

/** Today in India, wherever the server is. */
const INDIA_AHEAD_MS = 5.5 * 3_600_000;
export const dayInIndia = (now: number): Day => new Date(now + INDIA_AHEAD_MS).toISOString().slice(0, 10);

const two = (number: number) => String(number).padStart(2, "0");
/** A real day of the calendar, or null. */
function full(year: string, month: number, date: number): Day | null {
  const day = `${year}-${two(month)}-${two(date)}`;
  const time = Date.parse(`${day}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().startsWith(day) ? day : null;
}
export const isDay = (value: unknown): value is Day =>
  typeof value === "string" && /^(?:19|20)\d{2}(?:-\d{2}){0,2}$/.test(value) && full(value.slice(0, 4), Number(value.slice(5, 7) || 1), Number(value.slice(8, 10) || 1)) !== null;

/** Spoken numbers as digits, and other amounts, such as rupees or "12 years", as "#", so that none of them is taken for a year. */
const inDigits = (text: string, lang: SummaryLang) =>
  readAmounts(text, lang).reduceRight((all, { start, end, unit, value }) => `${all.slice(0, start)}${unit === "none" ? value : "#"}${all.slice(end)}`, text);
/** Spellings that differ only in a dot or a nasal are the same month. */
const plain = (text: string) => text.normalize("NFD").replaceAll("\u093c", "").replaceAll("म्ब", "ंब").replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966));

function find(text: string, lang: SummaryLang): { readonly day: Day; readonly rest: string } | null {
  // A date with dots or slashes is several numbers to a reader of amounts, so the text is also tried as it is.
  for (const words of [plain(text), plain(inDigits(text, lang))]) {
    for (const [i, shape] of SHAPES.entries()) {
      const match = shape.exec(words);
      if (!match) continue;
      const { year = "", name, month, date } = match.groups!;
      const rest = words.replace(match[0], " ");
      // Only words can show that a bare year is an amount of money.
      if (i === SHAPES.length - 1 && plain(inDigits(text, lang)).search(shape) < 0) return null;
      const number = name ? MONTHS.findIndex((names) => new RegExp(`^(?:${names})$`, "iu").test(name)) + 1 : Number(month);
      if (!date) return { day: name ? `${year}-${two(number)}` : year, rest };
      const day = full(year, number, Number(date)) ?? (name ? null : full(year, Number(date), number));
      return day === null ? null : { day, rest };
    }
  }
  return null;
}
/** The date that somebody wrote or said, as fully as they gave it. */
export const dayIn = (text: string, lang: SummaryLang): Day | null => find(text, lang)?.day ?? null;
/** Whether somebody gave a date and nothing else, as people do when they were asked for one. */
export function isBareDay(text: string, lang: SummaryLang): boolean {
  const found = find(text, lang);
  return found !== null && !/[\p{L}\p{N}]/u.test(found.rest.replace(/(?<![\p{L}\p{M}])(?:on|in|the|से|को|में|की|ला|मध्ये|रोजी|se|ko|mein|me)(?![\p{L}\p{M}])/giu, ""));
}

export function addYears(day: Day, years: number): Day {
  const moved = `${Number(day.slice(0, 4)) + years}${day.slice(4)}`;
  const isReal: boolean = isDay(moved);
  return isReal ? moved : moved.replace(/29$/, "28");
}

/** The same date some months later, or the last day of a month that is shorter. Needs a month to count from. */
export function addMonths(day: Day, months: number): Day {
  const all = monthOf(day) - 1 + months;
  const month = `${Math.floor(all / 12)}-${two((all % 12) + 1)}`;
  if (day.length < 10) return month;
  const last = new Date(Date.UTC(Math.floor(all / 12), (all % 12) + 1, 0)).getUTCDate();
  return `${month}-${two(Math.min(Number(day.slice(8)), last))}`;
}

const FORMATS: Readonly<Record<number, Intl.DateTimeFormatOptions>> = { 4: { year: "numeric" }, 7: { month: "long", year: "numeric" }, 10: { day: "numeric", month: "long", year: "numeric" } };
/** The month is always in words, so that a date that was read the wrong way round is easy to see. */
export const dayText = (day: Day, lang: SummaryLang): string =>
  new Intl.DateTimeFormat(`${lang}-IN-u-nu-latn`, { ...FORMATS[day.length], timeZone: "UTC" }).format(new Date(`${day.padEnd(7, "-01").padEnd(10, "-01")}T00:00:00Z`)).replace(",", "");

const monthOf = (day: Day) => Number(day.slice(0, 4)) * 12 + Number(day.slice(5, 7));
/** Full months from today. A day of the month counts only if it is known. */
const monthsTo = (day: Day, today: Day) => monthOf(day) - monthOf(today) - (day.length === 10 && day.slice(8) < today.slice(8) ? 1 : 0);
/** How long it is until a day. Null if it has come, is less than a month away, or only its year is known. */
export function timeTo(day: Day, today: Day): { readonly years: number; readonly months: number } | null {
  const months = day.length < 7 ? 0 : monthsTo(day, today);
  return months > 0 ? { years: Math.floor(months / 12), months: months % 12 } : null;
}
/** Full years since a day. Below zero if it has not come yet. */
export const yearsSince = (day: Day, today: Day): number =>
  Number(today.slice(0, 4)) - Number(day.slice(0, 4)) - (day.length > 4 && today.slice(5, day.length) < day.slice(5) ? 1 : 0);

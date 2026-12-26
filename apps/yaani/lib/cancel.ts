// Finds how long someone has to cancel, and counts the days. Only code reads the period, never a model.
// Missing a line is safer than promising a way out that isn't there, so anything unclear is left out.

export interface CancelWindow {
  /** The sentence, exactly as it is in the terms. */
  quote: string;
  days: number;
  /** "after" something starts, such as the day the money arrives, or "before" it ends or renews. */
  counts: "after" | "before";
  /** Working days depend on the company's holidays, so they are shown but never counted. */
  isWorking: boolean;
}

const MAX_DAYS = 366;
const DAY_MS = 86_400_000;
const WORDS: Readonly<Record<string, number>> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fourteen: 14, fifteen: 15, twenty: 20, thirty: 30, "forty-five": 45, sixty: 60, ninety: 90 };

const DAYS = String.raw`(?<days>\d{1,3})[- ](?<working>working |business )?(?:calendar )?days?\b`;
const EXIT = String.raw`\b(?:cancel|withdraw|terminat|surrender|return|exit)\w*`;
/** Words between "cancel" and the period, unless they show that it is about something else, such as a refund. */
const GAP = String.raw`(?:(?!refund|repa[iy]|\bpa(?:y|id)|credit|process|charge|\bfee|reply|respon).){0,160}?`;
const ENDS = String.raw`(?:renew|expir|\bend|\bterm\b)`;
const HI_DAYS = String.raw`(?<days>\d{1,3}) (?<working>कामकाजी |कार्य ?)?(?:दिनों|दिन)`;
const MR_DAYS = String.raw`(?<days>\d{1,3}) (?<working>कामकाजाच्या |कामाच्या )?`;
const HI_GAP = String.raw`(?:(?!रिफ|भुगतान|वापसी).){0,120}?`;
const MR_GAP = String.raw`(?:(?!परतावा|रिफंड|भरणा).){0,120}?`;

const RULES: readonly (readonly [CancelWindow["counts"], RegExp])[] = [
  ["before", new RegExp(`(?:${EXIT}|\\bnotice\\b)${GAP}${DAYS}(?:'|’)?(?: notice)? (?:before|prior to)\\b.{0,80}?${ENDS}`)],
  ["before", new RegExp(`${DAYS}(?:'|’)?(?: written)? notice (?:before|prior to)\\b.{0,80}?${ENDS}`)],
  ["after", new RegExp(`${EXIT}${GAP}\\bwithin (?:a period of |the first )?${DAYS}`)],
  ["after", new RegExp(`\\bwithin (?:a period of |the first )?${DAYS}${GAP}\\b(?:may|can|right|entitled|free) ${GAP}${EXIT}`)],
  ["after", new RegExp(`\\b(?:cooling[- ]off|free[- ]look|free trial)(?: period)?(?: of| is|:)? ${DAYS}`)],
  ["after", new RegExp(`${DAYS} (?:cooling[- ]off|free[- ]look|free trial)`)],
  ["after", new RegExp(`${HI_DAYS} (?:के|की) (?:भीतर|अंदर|अन्दर)${HI_GAP}(?:रद्द|लौटा)`)],
  ["before", new RegExp(`(?:नवीनीकरण|नवीकरण|रिन्यू|समाप्त|ख़त्म|खत्म).{0,60}?${HI_DAYS} पहले${HI_GAP}रद्द`)],
  ["after", new RegExp(`${MR_DAYS}(?:दिवसांच्या आत|दिवसांत)${MR_GAP}रद्द`)],
  ["before", new RegExp(`(?:नूतनीकरण|नवीकरण|संप).{0,60}?${MR_DAYS}दिवस (?:आधी|अगोदर|पूर्वी)${MR_GAP}रद्द`)],
];
/** The person can't cancel, or it is the company that can. */
const REFUSED = [
  /\b(?:cannot|can not|can['’]t|may not|must not|shall not|not be)\b/,
  /\b(?:we|company|lender|bank|insurer|provider|gym|landlord) (?:may|can|will|shall)\b/,
  /(?:रद्द|लौटा)(?: ?[^ ]+){0,3} (?:नहीं|नाही)/,
];

/** The same words in one form: plain digits, single spaces, and "thirty (30)" as 30. Null if the two numbers disagree. */
function plain(sentence: string): string | null {
  const text = sentence.toLowerCase().replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966)).replace(/\s+/g, " ")
    .replace(new RegExp(`\\b(${Object.keys(WORDS).join("|")})\\b`, "g"), (word) => String(WORDS[word]));
  if ([...text.matchAll(/(\d+) \((\d+)\)/g)].some(([, word, digits]) => word !== digits)) return null;
  return text.replace(/(\d+) \(\1\)/g, "$1");
}

/** Sentences as they are written. A line break inside a sentence, as in a scan, does not end it. */
const sentences = (text: string) => text.split(/(?<=[.।!?;])(?<!\b(?:rs|no|mr|mrs|ms)\.)\s+|\n\s*\n|\n(?=\s*(?:[-•*]|\d+[.)])\s)/i).map((part) => part.trim()).filter(Boolean);

export function cancelWindows(terms: string): CancelWindow[] {
  const found = sentences(terms).flatMap((quote): CancelWindow[] => {
    const text = plain(quote);
    if (!text || REFUSED.some((rule) => rule.test(text))) return [];
    for (const [counts, rule] of RULES) {
      const groups = rule.exec(text)?.groups;
      const days = Number(groups?.days);
      if (groups && days >= 1 && days <= MAX_DAYS) return [{ quote, days, counts, isWorking: Boolean(groups.working) }];
    }
    return [];
  });
  return found.filter(({ quote }, i) => found.findIndex((other) => other.quote === quote) === i);
}

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY_MS;
const dateOf = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/**
 * The last day that is safe however the company counts. The first day counts as day 1,
 * and "30 days before" leaves 30 full days, so it can be a day early but never a day late.
 */
export function lastSafeDay({ days, counts }: Pick<CancelWindow, "days" | "counts">, date: string): string | null {
  if (!/^20\d{2}-\d{2}-\d{2}$/.test(date)) return null;
  const day = dayNumber(date);
  if (!Number.isFinite(day) || dateOf(day) !== date) return null;
  return dateOf(counts === "after" ? day + days - 1 : day - days - 1);
}

export const daysLeft = (last: string, today: string): number => dayNumber(last) - dayNumber(today);

/** Calendar lines hold 75 bytes at most. A longer one continues after a space. */
function fold(line: string): string {
  const bytes = (text: string) => new TextEncoder().encode(text).length;
  const lines = [""];
  for (const letter of line) {
    if (bytes(lines.at(-1)! + letter) > 75) lines.push(" ");
    lines[lines.length - 1] += letter;
  }
  return lines.join("\r\n");
}

/** An all-day event, with a reminder at 9 in the morning the day before. */
export function calendarFile(date: string, title: string, { id, now }: { id: string; now: Date }): string {
  const compact = (value: string) => value.replaceAll("-", "");
  const safe = title.replace(/[\\,;]/g, (mark) => `\\${mark}`).replace(/\s+/g, " ");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Yaani//Cancel by//EN", "BEGIN:VEVENT", `UID:${id}@yaani`,
    `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, "")}`,
    `DTSTART;VALUE=DATE:${compact(date)}`, `DTEND;VALUE=DATE:${compact(dateOf(dayNumber(date) + 1))}`, `SUMMARY:${safe}`,
    "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${safe}`, "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT", "END:VCALENDAR", "",
  ].map(fold).join("\r\n");
}

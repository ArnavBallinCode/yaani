import { createHash } from "node:crypto";
import { increment, type Store } from "./store";

const HOUR = 3_600_000;
export const LIMITS = { sessions: 40, answers: 300, questions: 60, verify: 600, summaries: 30, translations: 60, speech: 200, portal: 600, signups: 20, suggestions: 30, practice: 2, practiceLines: 150, exams: 10, reminderChecks: 4, reminders: 4 } as const;

const perDay = () => Number(process.env.YAANI_DAILY_CALLS || 4_000);

/** A visitor's address is stored only as a hash that changes every day. */
function visitorKey(kind: keyof typeof LIMITS, ip: string, now: number): string {
  const day = new Date(now).toISOString().slice(0, 10);
  const who = createHash("sha256").update(`${day}|${process.env.SARVAM_API_KEY ?? ""}|${ip}`).digest("hex").slice(0, 24);
  return `limits/${day}/${kind}/${who}/${Math.floor(now / HOUR) % 24}`;
}

export async function belowLimit(db: Store, kind: keyof typeof LIMITS, ip: string, now: number): Promise<boolean> {
  return ((await db.get<number>(visitorKey(kind, ip, now)))?.value ?? 0) < LIMITS[kind];
}

export async function allow(db: Store, kind: keyof typeof LIMITS, ip: string, now = Date.now()): Promise<boolean> {
  return (await increment(db, visitorKey(kind, ip, now))) <= LIMITS[kind];
}

/** Counts calls to Sarvam against the day's cap. False means: carry on by typing, and let code alone grade. */
export async function spend(db: Store, calls: number, now = Date.now()): Promise<boolean> {
  return (await increment(db, `spend/${new Date(now).toISOString().slice(0, 10)}`, calls)) <= perDay();
}

/** Checks built in the portal share a cap of their own, so one busy site can never use up the samples' calls. */
export async function spendOnPortal(db: Store, calls: number, now = Date.now()): Promise<boolean> {
  return (await increment(db, `spend/${new Date(now).toISOString().slice(0, 10)}/portal`, calls)) <= Number(process.env.YAANI_DAILY_PORTAL_CALLS || 3_000);
}

/** Any website may show the summary, so it has a cap of its own and can never use up the calls the checks need. */
export async function spendOnSummaries(db: Store, calls: number, now = Date.now()): Promise<boolean> {
  return (await increment(db, `spend/${new Date(now).toISOString().slice(0, 10)}/summaries`, calls)) <= Number(process.env.YAANI_DAILY_SUMMARY_CALLS || 3_000);
}

/** The "Ask in your language" box is on every page and open to everyone, so it has a small cap of its own. */
export async function spendOnHelp(db: Store, calls: number, now = Date.now()): Promise<boolean> {
  return (await increment(db, `spend/${new Date(now).toISOString().slice(0, 10)}/help`, calls)) <= Number(process.env.YAANI_DAILY_HELP_CALLS || 600);
}

/** Typed practice is open to everyone and sends each line to Prism, so it has a cap of its own. Past it, our word lists read alone. */
export async function spendOnPractice(db: Store, now = Date.now()): Promise<boolean> {
  return (await increment(db, `spend/${new Date(now).toISOString().slice(0, 10)}/practice`)) <= Number(process.env.YAANI_DAILY_PRACTICE_LINES || 3_000);
}

/** The examiner is an agent that writes a page of answers each time, so it has a small cap of its own. */
export async function spendOnExams(db: Store, now = Date.now()): Promise<boolean> {
  return (await increment(db, `spend/${new Date(now).toISOString().slice(0, 10)}/exams`)) <= Number(process.env.YAANI_DAILY_EXAMS || 20);
}

/** Keep optional voice reminders out of the loan check budget. */
export async function reserveReminder(db: Store, now: number): Promise<boolean> {
  return (await increment(db, `spend/${new Date(now).toISOString().slice(0, 10)}/reminders`)) <= 100;
}

export const visitor = (request: Request): string =>
  request.headers.get("x-nf-client-connection-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";

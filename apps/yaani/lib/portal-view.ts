// What the portal's pages and its API share. Safe for the browser.
import type { Clause, ClauseKind, FigureUnit } from "@yaani/core/server";
import type { Lang } from "@yaani/core";

export type { Clause, ClauseEvent, ClauseKind, Figure, FigureUnit, Period } from "@yaani/core/server";

export interface LineView {
  readonly text: string;
  readonly figures: readonly { readonly text: string; readonly value: number; readonly unit: FigureUnit }[];
}

export interface Preview {
  readonly label: string;
  readonly explain: string;
  readonly first: string;
  readonly retry: string;
  readonly reexplain: string;
}

export interface ClauseView {
  readonly clause: Clause;
  readonly approved: boolean;
  /** Send this back to approve exactly what was shown. */
  readonly seen: string | null;
  readonly problem: string | null;
  readonly warnings: readonly string[];
  readonly lines: readonly string[];
  readonly preview: Readonly<Record<Lang, Preview>> | null;
  /** The right answers, in rupees. */
  readonly answers: { readonly first: number; readonly retry: number } | null;
}

export interface Live {
  readonly siteKey: string;
  readonly docId: string;
  readonly docHash: string;
  readonly origins: readonly string[];
  readonly publishedAt: number;
  /** The draft differs from what visitors get. */
  readonly changed: boolean;
}

/** The counts are shown in groups of this many, so a business can't tell how one customer did. */
export const RESULTS_STEP = 5;

/** How the checks on the published version ended. */
export interface LiveResults {
  readonly finished: number;
  readonly understood: number;
  /** Answered at the first try, after another try, or handed to a person. */
  readonly questions: readonly { readonly id: string; readonly label: string; readonly line: string; readonly first: number; readonly later: number; readonly person: number }[];
}

export interface ProjectView {
  readonly id: string;
  readonly version: string;
  readonly company: string;
  readonly origins: readonly string[];
  readonly terms: string;
  readonly lines: readonly LineView[];
  readonly clauses: readonly ClauseView[];
  readonly live: Live | null;
  /** Null until enough checks have finished. */
  readonly results: LiveResults | null;
}

export interface ProjectRow {
  readonly id: string;
  readonly company: string;
  readonly isLive: boolean;
}

export interface KindInfo {
  readonly name: string;
  readonly hint: string;
  readonly slots: readonly { readonly name: string; readonly label: string; readonly unit: FigureUnit; readonly optional?: boolean }[];
}

export const KINDS: Readonly<Record<ClauseKind, KindInfo>> = {
  each_time: { name: "A charge each time", hint: "Late fees, bounced payments, missed bookings", slots: [{ name: "charge", label: "The charge", unit: "rupees" }] },
  repeats: {
    name: "A price that repeats", hint: "Subscriptions, renewals, monthly fees",
    slots: [{ name: "price", label: "Price each time", unit: "rupees" }, { name: "start", label: "One-time amount", unit: "rupees", optional: true }],
  },
  leave_early: {
    name: "Leaving early", hint: "A share of the fees for the months that are left",
    slots: [{ name: "share", label: "Share of the remaining fees", unit: "percent" }, { name: "price", label: "Fee every month", unit: "rupees" }, { name: "term", label: "Minimum time", unit: "months" }],
  },
  cut_first: {
    name: "Cut before it arrives", hint: "Processing fees on a loan or advance",
    slots: [{ name: "total", label: "The full amount", unit: "rupees" }, { name: "fee", label: "What is cut", unit: "rupees" }],
  },
  percent: { name: "A percentage charge", hint: "Surcharges, commission, early closure", slots: [{ name: "share", label: "The percentage", unit: "percent" }] },
};

export const EVENT_NAMES = {
  missed_payment: "a payment is missed", bounced_payment: "a payment bounces", missed_booking: "a booking is missed", late_day: "a day passes late", other: "the charge applies",
} as const;

export const MAX_TERMS = 150_000;
export const MAX_FILE = 4_000_000;

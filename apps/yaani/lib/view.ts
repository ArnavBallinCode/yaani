// What the server tells the widget. Nothing secret here, so the browser can use this file.
import type { CheckLang, DocId, StepKind, Verdict } from "@yaani/core";

/** One line Yaani says. `clip` is the key for its recording, or null when it is text only. */
export interface Line {
  readonly text: string;
  readonly clip: string | null;
  /** Loudness from a, silent, to j, `MOUTH_FPS` times a second, so the pen's mouth follows the voice. */
  readonly mouth: string;
  readonly points: readonly PenPoint[];
}

export const MOUTH_FPS = 12;

/** Words in the terms that the pen marks, `at` seconds into the line. */
export interface PenPoint {
  readonly at: number;
  readonly words: string;
  readonly mark: "underline" | "circle";
  readonly note: string;
}

/** Where some words are in a longer text, for `slice`. */
export interface Slip {
  readonly start: number;
  readonly end: number;
}

export interface Fact {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly quote: string;
}

export interface Point {
  readonly id: string;
  readonly label: string;
  readonly status: "open" | "passed" | "needs_help";
  readonly tries: number;
}

export interface Result {
  readonly headline: string;
  readonly guess: string | null;
  readonly truth: string | null;
  readonly facts: readonly Fact[];
}

export interface View {
  readonly id: string;
  readonly docId: DocId;
  readonly lang: CheckLang;
  /** Goes up with every accepted answer. An answer for an older turn is refused. */
  readonly turn: number;
  readonly status: "active" | "passed" | "needs_help";
  readonly step: { readonly id: string; readonly kind: StepKind; readonly label: string; readonly index: number; readonly total: number };
  readonly verdict: Verdict | null;
  /** What Yaani heard, or what was typed. Shown back once and not kept. */
  readonly heard: string | null;
  /** The words in `heard` that don't match the terms. Strike them out only when `verdict` is "wrong". */
  readonly slips: readonly Slip[];
  readonly feedback: readonly Line[];
  readonly prompt: Line | null;
  /** The exact lines of the terms behind this step. */
  readonly quotes: readonly string[];
  /** Lines behind the questions answered correctly so far. */
  readonly understood: readonly string[];
  /** A previously explained clause for a separate agreement pane. Never the worked answer. */
  readonly checkClause?: string;
  readonly input: "answer" | "continue" | "confirm" | "none";
  readonly offerHelp: boolean;
  /** The two inputs to a shortfall question, never its answer. */
  readonly shortfall?: { course: string; needed: string; deposit: string; arrives: string };
  readonly estimateHint?: string;
  /** Only on the reveal step. */
  readonly reveal: { readonly guess: string | null; readonly truth: string; readonly right: boolean } | null;
  readonly points: readonly Point[];
  readonly result: Result | null;
}

export type ErrorCode =
  | "bad_request" | "not_found" | "not_allowed" | "too_many" | "old_turn" | "voice_unavailable" | "voice_paused" | "not_passed" | "server"
  | "nothing_to_read" | "not_heard" | "no_mic" | "summary_unavailable" | "summary_paused" | "bad_file";

export interface Failure {
  readonly error: ErrorCode;
  /** Sent with `old_turn`, so the widget can catch up. */
  readonly view?: View;
}

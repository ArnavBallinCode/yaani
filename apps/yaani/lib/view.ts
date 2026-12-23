// What the server tells the widget. Types only, so the browser can use this file.
import type { DocId, Lang, StepKind, Verdict } from "@yaani/core";

/** One line Yaani says. `clip` is the key for its recording, or null when it is text only. */
export interface Line {
  readonly text: string;
  readonly clip: string | null;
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
  readonly truth: string;
  readonly facts: readonly Fact[];
}

export interface View {
  readonly id: string;
  readonly docId: DocId;
  readonly lang: Lang;
  /** Goes up with every accepted answer. An answer for an older turn is refused. */
  readonly turn: number;
  readonly status: "active" | "passed" | "needs_help";
  readonly step: { readonly id: string; readonly kind: StepKind; readonly label: string; readonly index: number; readonly total: number };
  readonly verdict: Verdict | null;
  /** What Yaani heard, or what was typed. Shown back once and not kept. */
  readonly heard: string | null;
  readonly feedback: readonly Line[];
  readonly prompt: Line | null;
  /** The exact lines of the terms behind this step. */
  readonly quotes: readonly string[];
  readonly input: "answer" | "continue" | "confirm" | "none";
  readonly offerHelp: boolean;
  /** Only on the reveal step. */
  readonly reveal: { readonly guess: string | null; readonly truth: string; readonly right: boolean } | null;
  readonly points: readonly Point[];
  readonly result: Result | null;
}

export type ErrorCode =
  | "bad_request" | "not_found" | "not_allowed" | "too_many" | "old_turn" | "voice_unavailable" | "voice_paused" | "not_passed" | "server"
  | "nothing_to_read" | "summary_unavailable" | "summary_paused";

export interface Failure {
  readonly error: ErrorCode;
  /** Sent with `old_turn`, so the widget can catch up. */
  readonly view?: View;
}

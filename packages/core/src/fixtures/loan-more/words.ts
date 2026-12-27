import type { HeadlineCase } from "../../types";
import type { commonScripts, loanFixture } from "../server";

type Script = keyof typeof loanFixture.scripts | keyof typeof commonScripts;
type Step = (typeof loanFixture.steps)[number]["id"];

/**
 * The sample loan's check in one more language. Every `{name}` is a figure that code fills in, so no amount is typed here.
 * All of it is a draft until a fluent speaker has read it aloud.
 */
export interface LoanWords {
  readonly scripts: Readonly<Record<Script, string>>;
  readonly steps: Readonly<Record<Step, string>>;
  readonly facts: Readonly<Record<"received" | "fee" | "instalment" | "totalRepaid" | "totalCost" | "lateCharge", string>>;
  readonly headlines: Readonly<Record<HeadlineCase, string>>;
  /** What the pen writes, and the spoken words that set it off, by the English in `server-loan.ts`. */
  readonly pen: Readonly<Record<string, string>>;
  readonly readBack: string;
  readonly units: Readonly<Record<"months" | "days", string>>;
}

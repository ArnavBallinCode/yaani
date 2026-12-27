import type { publicLabels } from "@yaani/core";
import type { AskWords } from "../ask-text";
import type { ReceiptText, UiText } from "../ui-text";
import type { ErrorCode } from "../view";

export type Label = Exclude<keyof typeof publicLabels, "type_instead" | "voice_unavailable">;

/** Every word that a check shows in one language, apart from the lines about the document itself. */
export interface CheckWords {
  readonly ui: UiText;
  readonly errors: Readonly<Record<ErrorCode, string>>;
  readonly ask: AskWords;
  readonly labels: Readonly<Record<Label, string>>;
  readonly receipt: ReceiptText;
}

/** Languages with scripts today. Adding "mr" here makes the compiler list every script that still needs it. */
export const LANGS = ["en", "hi", "mr"] as const;
export type Lang = (typeof LANGS)[number];
/** The sample loan's check also comes in these. Code grades English, Hindi and Marathi, so an answer in one of these is put into English first. */
export const MORE_CHECK_LANGS = ["bn", "gu", "kn", "ml", "od", "pa", "ta", "te"] as const;
export type MoreCheckLang = (typeof MORE_CHECK_LANGS)[number];
export type CheckLang = Lang | MoreCheckLang;
export type Localized = Readonly<Record<Lang, string>>;

/** The two samples that ship with Yaani. Documents built in the portal have ids of their own. */
export type SampleId = "udaan-loan-v1" | "dumroo-gym-v1";
export type DocId = string;
export type YesNo = "yes" | "no";
export type Verdict = "follow_up" | "correct" | "wrong" | "unclear" | "ack_only" | "dont_know" | "question";

/** One line Yaani says or shows. `reviewed` turns true only after a fluent speaker has read it aloud. */
export interface Script {
  readonly text: Localized;
  readonly reviewed: boolean;
}

/** An exact piece of the terms: `text === terms.slice(start, end)`. */
export interface Quote {
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

// ---- Safe for the browser ----

export type StepKind = "guess" | "reveal" | "explain" | "check";

export interface PublicStep {
  readonly id: string;
  readonly kind: StepKind;
  readonly label: Script;
}

export interface PublicDoc {
  readonly id: DocId;
  readonly company: string;
  readonly fictional: boolean;
  readonly title: Script;
  readonly offer: Script;
  readonly terms: string;
  readonly steps: readonly PublicStep[];
}

// ---- Server only: these hold truths, or lines that reveal them ----

export type FactUnit = "rupees" | "percent" | "percent_per_year" | "months" | "days";

interface FactBase {
  readonly label: Script;
  readonly value: number;
  readonly unit: FactUnit;
  /** The lines the value is stated in, or is worked out from. */
  readonly quotes: readonly Quote[];
}

export interface StatedFact extends FactBase {
  readonly kind: "stated";
}

export interface ComputedFact extends FactBase {
  readonly kind: "computed";
  readonly formula: string;
}

export type Fact = StatedFact | ComputedFact;

export interface KnownMistake<K extends string = string> {
  readonly amount: number;
  readonly reply: K;
}

/** What a question is about, with the document's figures that a right answer may mention. */
export type Topic =
  /** `asksCover`: the question is whether the loan is enough, so a "yes" beside the right amount contradicts it. */
  | { readonly kind: "course_fee"; readonly loan: number; readonly fee: number; readonly arrives: number; readonly needed: number; readonly asksCover: boolean }
  /** `instalment` is null when the document doesn't say what one is. */
  | {
      readonly kind: "late_charge";
      readonly charge: number;
      readonly missed: number;
      readonly instalment: number | null;
      /** Optional facts from the same document. These never count as answers to the late charge. */
      readonly disbursal?: { readonly loan: number; readonly fee: number; readonly arrives: number };
    }
  | { readonly kind: "exit_fee"; readonly monthlyFee: number; readonly monthsLeft: number; readonly termMonths: number; readonly sharePercent: number }
  /** Any other money the person pays. Working may use only these figures, this count of months or years, and this share. */
  | {
      readonly kind: "amount";
      readonly figures: readonly number[];
      readonly count: number | null;
      readonly share: { readonly percent: number; readonly of: number } | null;
    };

/** A question that code grades by its amount. `K` is the fixture's script keys. */
export interface AmountQuestion<K extends string = string> {
  readonly question: K;
  readonly topic: Topic;
  readonly truth: number;
  /** Amounts that match. Always includes `truth`. */
  readonly acceptedAmounts: readonly number[];
  /** Where 2% is too wide: the largest gap allowed, in rupees. */
  readonly gaps?: readonly { readonly amount: number; readonly rupees: number }[];
  /** Amounts the question itself says. Ignored when the answer has another amount. */
  readonly quotedAmounts: readonly number[];
  /**
   * True or related amounts that do not answer the question. They never match and never count as wrong:
   * an amount step gives `unclear`, a situation step treats them as "no matching amount".
   */
  readonly nearMissAmounts: readonly number[];
  readonly nearMissReply: K | null;
  readonly knownMistakes: readonly KnownMistake<K>[];
  /** What a matching reason must say, for Prism. Null means that only an amount can pass. */
  readonly rubric: string | null;
}

export interface CheckVersion<K extends string = string> extends AmountQuestion<K> {
  readonly kind: "situation" | "amount";
  /** Null when the question is not a yes/no question. */
  readonly expectedYesNo: YesNo | null;
  /** Prism labels meaning with this. On an `amount` check and on a retry, a reason alone never passes. */
  readonly rubric: string;
  /** Asked after a `follow_up` verdict. An `amount` check never gives that verdict, so it repeats itself here. */
  readonly followUp: AmountQuestion<K>;
  /** Replaces this version when Prism is unavailable. Same truth, graded by code alone. */
  readonly prismOutage: AmountQuestion<K>;
}

/** Where the pen points while a line is spoken. */
export interface Pointer {
  /** The spoken words that set it off. One string when every language says it the same way, as with amounts. */
  readonly at: string | Localized;
  /** The exact words in the terms. */
  readonly words: string;
  readonly mark: "underline" | "circle";
  /** What the pen writes beside them. A sum is written as "a − b = c". */
  readonly note: Localized;
}

export interface GuessStep<K extends string = string> {
  readonly id: string;
  readonly kind: "guess";
  readonly question: K;
  readonly truth: number;
  readonly quotedAmounts: readonly number[];
}

export interface RevealStep<K extends string = string> {
  readonly id: string;
  readonly kind: "reveal";
  readonly right: K;
  /** Also used when the person gave no number. */
  readonly wrong: K;
  readonly quotes: readonly Quote[];
}

export interface ExplainStep<K extends string = string> {
  readonly id: string;
  readonly kind: "explain";
  readonly script: K;
  readonly quotes: readonly Quote[];
}

export interface CheckStep<K extends string = string> {
  readonly id: string;
  readonly kind: "check";
  readonly first: CheckVersion<K>;
  readonly retry: CheckVersion<K>;
  /** Said before the retry. Gives the rule and the first version's answer, never the retry's. */
  readonly reexplain: K;
  /** Shown when the point ends in `needs_help` after two wrong answers. States the retry's answer. */
  readonly finalAnswer: K;
  readonly quotes: readonly Quote[];
}

export type Step<K extends string = string> = GuessStep<K> | RevealStep<K> | ExplainStep<K> | CheckStep<K>;

/** How the guess compares with the truth. */
export type HeadlineCase = "expected_more" | "expected_less" | "right" | "no_number";

export interface ServerFixture<K extends string = string> {
  readonly id: DocId;
  readonly terms: string;
  readonly facts: Readonly<Record<string, Fact>>;
  readonly scripts: Readonly<Record<K, Script>>;
  readonly steps: readonly Step<K>[];
  readonly pointers: Readonly<Partial<Record<K, readonly Pointer[]>>>;
  /** `{difference}` is filled in by `resultHeadline`. */
  readonly headlines: Readonly<Record<HeadlineCase, Script>>;
}

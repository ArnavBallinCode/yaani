// Server only. What a check says and shows, in any language that it comes in.
import { LANGS, MORE_CHECK_LANGS, type CheckLang, type Lang, type Localized, type MoreCheckLang } from "@yaani/core";
import { commonScripts, loanFixture, loanIn, resultHeadline, type CheckDoc, type CheckLines } from "@yaani/core/server";

export const isMoreCheck = (lang: string): lang is MoreCheckLang => (MORE_CHECK_LANGS as readonly string[]).includes(lang);
/** The newer languages have lines for the sample loan only. */
export const langsOf = (docId: string): readonly CheckLang[] => (docId === loanFixture.id ? [...LANGS, ...MORE_CHECK_LANGS] : LANGS);

export const scriptText = ({ fixture }: CheckDoc, key: string): Localized =>
  (commonScripts as Record<string, { text: Localized }>)[key]?.text ?? fixture.scripts[key]!.text;

const indian = new Intl.NumberFormat("en-IN");
export const money = (value: number) => `₹${indian.format(value)}`;

const READ_BACK: Readonly<Record<Lang, (amount: number) => string>> = {
  en: (amount) => `I heard ${money(amount)}. Is that what you said?`,
  hi: (amount) => `मैंने ${indian.format(amount)} रुपये सुना। क्या आपने यही कहा?`,
  mr: (amount) => `मी ${indian.format(amount)} रुपये ऐकलं. तुम्ही हेच म्हणालात का?`,
};
const UNITS: Readonly<Record<Lang, Record<"months" | "days", string>>> = {
  en: { months: "months", days: "days" },
  hi: { months: "महीने", days: "दिन" },
  mr: { months: "महिने", days: "दिवस" },
};

export function linesFor(doc: CheckDoc, lang: CheckLang): CheckLines {
  if (isMoreCheck(lang)) {
    if (!langsOf(doc.fixture.id).includes(lang)) throw new Error(`${doc.fixture.id} has no lines in ${lang}`);
    return loanIn(lang);
  }
  return {
    script: (key) => scriptText(doc, key)[lang],
    pen: (words) => (typeof words === "string" ? words : words[lang]),
    step: (id) => doc.pub.steps.find((step) => step.id === id)!.label.text[lang],
    fact: (id) => doc.fixture.facts[id]!.label.text[lang],
    headline: (guess) => resultHeadline(doc.fixture, guess).text[lang],
    readBack: READ_BACK[lang],
    unit: (unit) => UNITS[lang][unit],
  };
}

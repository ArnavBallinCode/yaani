import type { ReadLang } from "./summary-view";

// The same words used in the reader's "What is interest?" explanations.
// A stem also catches e.g. the inflected Tamil வட்டியை.
const interest: Readonly<Record<ReadLang, RegExp>> = {
  en: /\binterest(?:s)?\b/i,
  hi: /ब्याज|व्याज/,
  mr: /व्याज|ब्याज/,
  bn: /সুদ/,
  gu: /વ્યાજ/,
  kn: /ಬಡ್ಡಿ/,
  ml: /പലിശ/,
  od: /ସୁଧ/,
  pa: /ਵਿਆਜ|ਬਿਆਜ/,
  ta: /வட்டி/,
  te: /వడ్డ[ీి]/,
  as: /সুদ/,
  mai: /ब्याज|व्याज/,
  ur: /سود|بیاج/,
};

const charge = /\b(?:fees?|charges?|surcharges?|penalt(?:y|ies))\b/i;
const clean = (text: string) => text.normalize("NFKC").replace(/\p{Cf}/gu, "");

/** Veto only. A fee and interest can have exactly the same digits and unit.
 * When the original mentions both, leave the distinction to the meaning check. */
export function addsInterest(english: string, rendering: string, lang: ReadLang): boolean {
  const original = clean(english);
  if (!charge.test(original) || interest.en.test(original)) return false;
  const proposed = clean(rendering);
  return interest[lang].test(proposed) || interest.en.test(proposed);
}

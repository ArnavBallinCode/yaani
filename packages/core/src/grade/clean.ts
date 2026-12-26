import { normaliseWord } from "../amounts/normalise";

/** Lower case, no nukta, one spelling for nasal signs, and English contractions written out. */
export function clean(text: string): string {
  return normaliseWord(text)
    .replace(/ँ/g, "ं")
    .replace(/’/g, "'")
    // Removing only the apostrophe would turn a single month's fee into months.
    .replace(/\bmonth's\b/g, "month")
    .replace(/\bcan(?:'?t|not)\b/g, "can not")
    .replace(/\bwon'?t\b/g, "will not")
    .replace(/\bain'?t\b/g, "is not")
    .replace(/\b(do|does|did|is|was|were|are|would|should|could|has|have)n'?t\b/g, "$1 not")
    .replace(/\b(i|it|you|we|they|that|there)'ll\b|\b(it|that)ll\b/g, "$1$2 will")
    .replace(/\bill be\b/g, "i will be")
    .replace(/\b(i|it|you|we|they|that|this|there)'d\b/g, "$1 would")
    .replace(/\bi'?m\b/g, "i am")
    .replace(/\b(you|we|they)'re\b/g, "$1 are")
    .replace(/\b(it|that|there|what)'?s\b/g, "$1 is")
    .replace(/'/g, "")
    // "I'm only going to get 76,400". Any other word in between stays, so "probably" is still a guess.
    .replace(/\b(?:am|is|are)((?: (?:only|just|still|now|probably|maybe))*)( not)?((?: (?:only|just|still|now))*) (?:going to|gonna)\b/g, "$1 will$2$3");
}

// Reasons not to trust a number that was read. Every one of them ends in "unclear", never in a pass.
import { clean, words, type AnswerText } from "./text";
import { bareYesNo, ENDS_NEGATED, NEGATION, withoutOpeningYesNo } from "./phrases";
import type { Topic } from "./topics";

const RUPEE = "(?: (?:rs|re|inr|rupees?|रुपये|रुपए|रुपया|रु|रूपये|₹|rupaye|rupay|rupiya))?";
const SKIP = "(?: (?:the|a|about|around|of|exactly|only|just))*";
const TIMES = "twice|thrice|double|doubled|triple|half|x|times|दुगना|दुगुना|दोगुना|आधा|आधी|आधे|dugna|duguna|dogna|aadha|adha|aadhi|adhi|aadhe";

const pattern = (source: string): RegExp => new RegExp(clean(source), "u");

/** Placed against a number, these make it a limit, a sum or another currency. */
const LIMIT_BEFORE = pattern(
  ` (?:(?:more|less|greater|fewer|higher|lower|bigger|smaller|other|rather) than|instead of|except|but|cancel|एक|ek|over|under|above|below|upto|up to|at least|at most|minimum|maximum|between|or|nor|ya|या|कम से कम|ज़्यादा से ज़्यादा|kam se kam|zyada se zyada|minus|plus|माइनस|प्लस|point|dollar|dollars|usd|पॉइंट|दशमलव)${SKIP}${RUPEE} $`,
);
const LIMIT_AFTER = pattern(
  `^${RUPEE} (?:or (?:more|less|above|below|nothing|not)|(?:or|ya|या)(?= $)|plus|minus|प्लस|माइनस|point|and above|and below|dollars?|usd|euros?|pounds?|months?|instal?lments?|emis?|years?|days?|weeks?|hours?|minutes?|times|baar|बार|महीने|दिन|साल|घंटे|हफ्ते|किस्त|किस्तें|mahine|din|saal|ghante|hafte|kist|तक|tak|से (?:भी )?(?:ज़्यादा|ज्यादा|कम|ऊपर|नीचे|अधिक|बड़ा|छोटा)|se (?:bhi )?(?:zyada|jyada|jada|kam|upar|uper|neeche|niche|adhik)) `,
);
const TIMES_BEFORE = pattern(` (?:${TIMES}|(?:[^ ]+ )(?:times|baar|bar|guna|बार|गुना))${SKIP}${RUPEE} $`);
const TIMES_AFTER = pattern(`^${RUPEE} (?:(?:का|की|के|ka|ki|ke) )?(?:${TIMES}|[^ ]+ (?:times|baar|guna|बार|गुना)) `);

/** "1,000 less" is a discount, but on a shortfall question it is the answer. */
const LESS_AFTER = pattern(`^${RUPEE} (?:less|कम|kam) `);

const EACH = words(
  "each|per|every|apiece|monthly|हर|प्रति|har|prati|(?:one|single|1|एक|ek) (?:missed )?(?:instalment|installment|emi|month|किस्त|महीने|महीना|kist|kisht|mahine|mahina)|for one|for 1|a (?:day|week|month)|single|separately|अलग अलग|alag alag",
);
const TAKEN_BACK = words(
  "anything but|disagree|refuse|all but|wrong|incorrect|false|untrue|thought|refund|refunded|discount|गलत|सोचा था|लगा था|वापस|galat|galt|socha tha|laga tha|wapas|vapas|wapis",
);
const SCALE_WORD = /^\p{L}*(?:hundred|thousand|lakh|lac|crore|hazaa?r|hajaa?r|हजार|लाख|करोड)$|^(?:\p{L}*[a-z]n?ch|chh?e|saat|aath|nau|das|teen|char|chaar|do|ek)?sau$|^सौ$/u;

export type AmountDoubt = "taken_back" | "negated" | "limit" | "multiplied" | "sign" | "repeated" | "wrong_role";

/** Digits or number words that `readAmounts` saw but did not return. */
export function hasLeftover(text: AnswerText): boolean {
  let end = 0;
  let rest = "";
  for (const number of text.numbers) {
    rest += `${text.raw.slice(end, number.start)} `;
    end = number.end;
  }
  rest += text.raw.slice(end);
  const tokens = clean(rest).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return tokens.some((token) => SCALE_WORD.test(token) || (/\p{N}/u.test(token) && !/^\d+(?:st|nd|rd|th|वां|वीं|वें)$/u.test(token)));
}

interface Around {
  readonly before: string;
  readonly after: string;
}

/** The words of the same statement on each side of a number, up to the next rupee amount. */
function around(clause: string, index: number, mayOpenWithNo: boolean): Around {
  const [left = "", right = ""] = clause.split(` @${index} `);
  let before = ` ${left.split(/@\d+/).at(-1)!.trim()} `;
  if (mayOpenWithNo) before = withoutOpeningYesNo(before);
  return { before: before.replace(/^\s+$/, " "), after: ` ${right.split(/@\d+/)[0]!.trim()} ` };
}

export interface DoubtContext {
  readonly value: number;
  /** Other amounts accepted along with this one, which may follow it: "3,600 cut and 76,400 comes". */
  readonly together: readonly number[];
  /** "no, 3,600" may open with the answer. Only true where "no" is the right answer to a yes/no question. */
  readonly noIsAnAnswer: boolean;
  readonly topic: Topic | null;
  /** Whether an accepted amount is the one asked for (3,600 short) or a related one (76,400 arriving). Null when the amount is not accepted. */
  readonly role: "asked_for" | "related" | null;
}

/** True when the statement around the number denies it. */
export function isNegated(text: AnswerText, value: number, noIsAnAnswer: boolean, topic: Topic | null): boolean {
  return text.clauses.some((original, position) => {
    const indexes = [...original.matchAll(/ @(\d+)(?= )/g)].map((match) => Number(match[1]));
    return indexes.some((index) => {
      if (text.amounts[index]?.value !== value) return false;
      const closed = topic?.closedStatement;
      const clause = closed ? original.replace(closed, " ").replace(/ +/g, " ") : original;
      const { before, after } = around(clause, index, noIsAnAnswer);
      if (NEGATION.test(before) || NEGATION.test(after)) return true;
      // "it is not, I think, 1,000"
      return text.clauses.slice(0, position).some((earlier) => ENDS_NEGATED.test(earlier));
    });
  });
}

/** Why the amount cannot be trusted, or null. `text` is one of the two texts. */
export function doubtAmount(text: AnswerText, context: DoubtContext): AmountDoubt | null {
  const { value, together, noIsAnAnswer, topic, role } = context;
  if (TAKEN_BACK.test(text.all)) return "taken_back";
  if (isNegated(text, value, noIsAnAnswer, topic)) return "negated";

  // "1,000, no"
  const later = text.clauses.slice(firstClauseWith(text, value) + 1);
  if (!noIsAnAnswer && later.some((clause) => bareYesNo(clause) === "no")) return "negated";

  for (const clause of text.clauses) {
    for (const [index, amount] of text.amounts.entries()) {
      if (amount.value !== value || !clause.includes(` @${index} `)) continue;
      const { before, after } = around(clause, index, false);
      if (LIMIT_BEFORE.test(before) || LIMIT_AFTER.test(after) || (topic === null && LESS_AFTER.test(after))) return "limit";
      if (TIMES_BEFORE.test(before) || TIMES_AFTER.test(after)) return "multiplied";
      if (role !== null && topic?.wrongRole(clause, role === "asked_for")) return "wrong_role";
    }
  }

  for (const [index, amount] of text.amounts.entries()) {
    if (amount.value !== value) continue;
    const before = text.raw.slice(0, amount.start);
    const after = text.raw.slice(amount.end);
    if (/(?:^|[\s(])[-−]\s?(?:₹|rs\.?|inr)?\s?$/iu.test(before) && !/\p{L}\s+[-−]\s(?:₹|rs\.?|inr)?\s?$/iu.test(before)) return "sign";
    if (/[+×*/$€£<>]\s*(?:₹|rs\.?|inr)?\s*$/iu.test(before)) return "sign";
    if (/^\s*(?:₹|rs\.?|rupees?)?\s*(?:[+×*$€£<>]|\/(?!-))/iu.test(after)) return "sign";
    const next = text.amounts[index + 1];
    // "1,000 and 1,000" and "1,000-1,000" may mean 1,000 for each.
    if (next && (next.value === value || !together.includes(next.value)) && /^[^\p{L}]*(?:(?:rs|rupees?|रुपये|रुपए|rupaye)[^\p{L}]*)?(?:and|plus|और|aur|\+)?[^\p{L}]*(?:rs[^\p{L}]*)?$/iu.test(text.raw.slice(amount.end, next.start))) {
      return "repeated";
    }
  }
  return null;
}

const firstClauseWith = (text: AnswerText, value: number): number =>
  text.clauses.findIndex((clause) => text.amounts.some((amount, i) => amount.value === value && clause.includes(` @${i} `)));

/** "1,000 each" is not a total. It stops a pass but does not excuse a wrong amount. */
export const isPerUnit = (text: AnswerText): boolean => EACH.test(text.all);

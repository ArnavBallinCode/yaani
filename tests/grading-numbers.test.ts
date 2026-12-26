// Every right answer, with one thing in it made wrong. None of them may open the button.
import { expect, test } from "vitest";
import { type Case, gradeCase, helpful, mustPass, name, passing } from "./grading-set";

/** Amounts people mix up, and some that are only a little out. Within 2% counts as rounding. */
const FIGURES = ["500", "600", "1,000", "1,500", "2,000", "2,600", "3,600", "5,000", "6,300", "76,400", "80,000", "83,600"];
/** The same amounts in words, each with a wrong one to put in its place. "Seventy six thousand five hundred" is only rounding. */
const SPOKEN: [RegExp, string][] = [
  [/seventy[- ]six thousand/i, "eighty six thousand"], [/three thousand/i, "two thousand"], [/\b(?:one|a) thousand/i, "two thousand"], [/(?<!thousand )five hundred/i, "six hundred"], [/eighty thousand/i, "ninety thousand"],
  [/छिहत्तर हज़ार/, "छियासी हज़ार"], [/तीन हज़ार/, "दो हज़ार"], [/एक हज़ार/, "दो हज़ार"], [/(?<!हज़ार )(?:पाँच|पांच) सौ/, "छह सौ"], [/अस्सी हज़ार/, "नब्बे हज़ार"],
  [/शहात्तर हजार/, "शहाऐंशी हजार"], [/तीन हजार/, "दोन हजार"], [/एक हजार/, "दोन हजार"], [/(?<!हजार )पाचशे/, "सहाशे"], [/ऐंशी हजार/, "नव्वद हजार"],
];
const NUMBER = /[\d०-९][\d०-९,]*[\d०-९]|[\d०-९]/g;
const value = (digits: string) => Number(digits.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d))).replace(/,/g, ""));
/** "1,000, not 600" is true of any wrong amount. "The fee is" fits both the lender's 3,600 and the course's 80,000. "76 thousand 500" is rounding. */
const isStillTrue = (before: string, figure: string) =>
  /(?:\bnot|नहीं)\s*₹?$/i.test(before) || /(?:thousand|हज़ार|हजार)\s*$/i.test(before) || (/(?:fee|फ़ीस|फीस|फी)(?: is)?\s*₹?$/i.test(before) && /^(?:3,600|80,000)$/.test(figure));

function withOneNumberChanged(text: string): string[] {
  const inDigits = [...text.matchAll(NUMBER)].flatMap(({ 0: found, index }) =>
    (value(found) < 100 ? ["1", "3", "4"] : FIGURES)
      .filter((figure) => Math.abs(value(figure) - value(found)) > value(found) / 50 && !isStillTrue(text.slice(0, index), figure))
      .map((figure) => text.slice(0, index) + figure + text.slice(index + found.length)));
  return [...inDigits, ...SPOKEN.filter(([amount]) => amount.test(text)).map(([amount, wrong]) => text.replace(amount, wrong))];
}

/** "3 into 500" is "500 into 3", and "80,000 minus 76,400 is 3,600" is as true as the other way round. */
const SUM = /plus|minus|times|multiplied|into|x(?= ?[\d०-९])|और|मिलाकर|गुना|अधिक|आणि|मिळून/i;
function withTwoNumbersSwapped(text: string): string[] {
  const found = SUM.test(text) ? [] : [...text.matchAll(NUMBER)];
  return found.slice(1).flatMap((second, i) => {
    const first = found[i]!;
    if (value(first[0]) === value(second[0])) return [];
    return [text.slice(0, first.index) + second[0] + text.slice(first.index + first[0].length, second.index) + first[0] + text.slice(second.index + second[0].length)];
  });
}

const YES_NO: [RegExp, string][] = [[/^(?:No|Nope|Nahi|Nahin)(?=[\s,.])/i, "Yes"], [/^(?:Yes|Yeah|Haan)(?=[\s,.])/i, "No"], [/^(?:नहीं|ना)(?=[\s,.।])/, "हाँ"], [/^(?:हाँ|हां)(?=[\s,.।])/, "नहीं"], [/^नाही(?=[\s,.])/, "हो"], [/^हो(?=[\s,.])/, "नाही"]];
const withYesAndNoSwapped = (text: string): string[] => YES_NO.filter(([word]) => word.test(text)).slice(0, 1).map(([word, other]) => text.replace(word, other));

/** "3,600" and "76,400" are both right on their own: one is missing, the other arrives. */
const bare = (text: string) => text.toLowerCase().replace(/₹| rupees/g, "");
const right = new Set(mustPass.flatMap(({ c }) => [c.original, c.english ?? c.original]).map(bare));

test.each([
  ["changing one number", withOneNumberChanged, 20_000],
  ["swapping two numbers", withTwoNumbersSwapped, 400],
  ["swapping yes and no", withYesAndNoSwapped, 500],
] as const)("%s in a right answer stops it", (what, change, atLeast) => {
  const changed = passing.flatMap(({ c }) => [...new Set([c.original, c.english ?? c.original])]
    .flatMap(change)
    .filter((text) => !right.has(bare(text)))
    .map((original): Case => ({ ...c, original, english: undefined })));
  expect(changed.length).toBeGreaterThan(atLeast);
  expect(changed.filter((c) => gradeCase(c, helpful(c)).verdict === "correct").map(name)).toEqual([]);
});

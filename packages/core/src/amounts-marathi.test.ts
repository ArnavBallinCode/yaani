import { expect, test } from "vitest";
import { readAmounts } from "./amounts";
import { foldDevanagari } from "./amounts/normalise";
import { HINDI } from "./amounts/words";
import { MARATHI } from "./amounts/words-marathi";

const values = (text: string) => readAmounts(text, "mr").map(({ value, unreadable }) => (unreadable ? "unreadable" : value));

test.each<[string, (number | string)[]]>([
  ["७६४००", [76400]],
  ["76 हजार 400", [76400]],
  ["शहात्तर हजार चारशे", [76400]],
  ["शहात्तर हजार चारशे रुपये", [76400]],
  ["दीड लाख", [150000]],
  ["दीड हजार", [1500]],
  ["अडीच हजार", [2500]],
  ["साडेपाच हजार", [5500]],
  ["साडे पाच हजार", [5500]],
  ["तीन हजार सहाशे", [3600]],
  ["तीन हजार सहाशेच", [3600]],
  ["साडेतीन हजार", [3500]],
  ["साडेतीनशे", [350]],
  ["सोळाशे", [1600]],
  ["एक हजार सहाशे रुपये", [1600]],
  ["पंधराशे", [1500]],
  ["दीडशे", [150]],
  ["अडीचशे", [250]],
  ["सव्वा लाख", [125000]],
  ["सव्वादोन हजार", [2250]],
  ["पावणेदोन लाख", [175000]],
  ["पावणे दोन लाख", [175000]],
  ["सहा हजार सातशे पन्नास", [6750]],
  ["पावणेसात हजार", [6750]],
  ["साडेचार हजार", [4500]],
  ["तेरा हजार पाचशे", [13500]],
  ["एकोणीस हजार", [19000]],
  ["ऐंशी हजार", [80000]],
  ["अठ्ठ्याहत्तर हजार", [78000]],
  ["एकोणऐंशी हजार", [79000]],
  ["हजार रुपये", [1000]],
  ["एकूण हजार रुपये", [1000]],
  ["पाचशे पाचशे", [500, 500]],
  ["शंभर रुपये", [100]],
  ["76,400च", [76400]],
  ["80 हजारांची फी", [80000]],
  ["तीन हजार किंवा पाच हजार", [3000, 5000]],
  // Hindi mixed in is still read, so it cannot hide a second amount.
  ["तीन हजार सहाशे, पाँच हज़ार", [3600, 5000]],
  ["आधी हजार रुपये कापतील", [1000]],
  ["काहीतरी हजार", ["unreadable"]],
])("%s", (text, expected) => expect(values(text)).toEqual(expected));

test("counts keep their unit", () => {
  expect(readAmounts("दोन हप्ते चुकले तर 1,000 रुपये", "mr").map(({ value, unit }) => [value, unit])).toEqual([[2, "instalments"], [1000, "INR"]]);
  expect(readAmounts("9 महिन्यांची 50 टक्के", "mr").map(({ value, unit }) => [value, unit])).toEqual([[9, "months"], [50, "percent"]]);
});

test("every number from 0 to 99 has a word, and no word means another number in Hindi", () => {
  const known = new Set([...MARATHI.words.values()].map(({ num }) => num));
  expect(Array.from({ length: 100 }, (_, i) => i).filter((i) => !known.has(i))).toEqual([]);
  const clashes = [...MARATHI.words].filter(([word, { num }]) => num !== undefined && HINDI.words.get(foldDevanagari(word))?.num !== undefined && HINDI.words.get(word)!.num !== num);
  expect(clashes).toEqual([]);
});

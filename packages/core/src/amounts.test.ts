import { describe, expect, test } from "vitest";
import { readAmounts, type AmountLang } from "./amounts";
import { ENGLISH, HINDI, HINDI_ROMAN } from "./amounts/words";

/** "76400" for a bare number, "76400 INR" with a unit, "?" and the text when unreadable. */
const read = (text: string, lang: AmountLang) =>
  readAmounts(text, lang).map((a) => a.unreadable ? `?${a.text}` : (a.unit === "none" ? `${a.value}` : `${a.value} ${a.unit}`));

const both: AmountLang[] = ["en", "hi"];

describe("digits", () => {
  test.each([
    ["76400", ["76400"]],
    ["76,400", ["76400"]],
    ["₹76,400", ["76400 INR"]],
    ["Rs. 76,400", ["76400 INR"]],
    ["Rs.76,400/-", ["76400 INR"]],
    ["76,400/-", ["76400 INR"]],
    ["INR 76400.", ["76400 INR"]],
    ["76,400 rupees", ["76400 INR"]],
    ["७६४००", ["76400"]],
    ["₹७६,४००", ["76400 INR"]],
    ["1,50,000", ["150000"]],
    ["150,000", ["150000"]],
    ["76.4k", ["76400"]],
    ["₹76.4K", ["76400 INR"]],
    ["1.5 lakh", ["150000"]],
    ["1.5L", ["150000"]],
    ["2 cr", ["20000000"]],
    ["1½ lakh", ["150000"]],
    [".5 lakh", ["50000"]],
    ["1.1 lakh", ["110000"]],
    ["1 lakh 50 thousand", ["150000"]],
    ["76 thousand 400", ["76400"]],
    ["-3600", ["3600"]],
    ["₹500-1000", ["500 INR", "1000"]],
    ["500 ₹1000", ["500", "1000 INR"]],
    ["500 rupees 1000", ["500 INR", "1000"]],
    ["the 2nd month", []],
    // Not a valid number, so every piece is kept: ambiguous, never one confident wrong amount.
    ["500,1000", ["500", "1000"]],
    ["9".repeat(400), ["?" + "9".repeat(400)]],
  ])("%s", (text, want) => {
    for (const lang of both) expect(read(text, lang)).toEqual(want);
  });
});

describe("English words", () => {
  test.each([
    ["seventy-six thousand four hundred", ["76400"]],
    ["Seventy six thousand and four hundred rupees", ["76400 INR"]],
    ["one and a half lakh", ["150000"]],
    ["a lakh and a half", ["150000"]],
    ["half a lakh", ["50000"]],
    ["a thousand rupees", ["1000 INR"]],
    ["three thousand six hundred", ["3600"]],
    ["thirty six hundred", ["3600"]],
    ["one hundred and fifty thousand", ["150000"]],
    ["two fifty", ["250"]],
    ["one thousand two hundred fifty", ["1250"]],
    ["fifty sixty rupees", ["50", "60 INR"]],
    ["five hundred or one thousand", ["500", "1000"]],
    ["one thousand or five hundred", ["1000", "500"]],
    ["twelve thousand seven thousand", ["12000", "7000"]],
    ["thousands of rupees", []],
    ["half of it", []],
  ])("%s", (text, want) => {
    for (const lang of both) expect(read(text, lang)).toEqual(want);
  });
});

describe("Hindi in Devanagari", () => {
  test.each([
    ["76 हज़ार 400", ["76400"]],
    ["छिहत्तर हज़ार चार सौ", ["76400"]],
    ["छिहत्तर हज़ार चार सौ रुपये", ["76400 INR"]],
    ["डेढ़ लाख", ["150000"]],
    ["ढाई हज़ार", ["2500"]],
    ["साढ़े पाँच हज़ार", ["5500"]],
    ["साढ़े 47,000", ["47500"]],
    ["सवा लाख", ["125000"]],
    ["सवा दो लाख", ["225000"]],
    ["सवा सौ", ["125"]],
    ["पौने दो लाख", ["175000"]],
    ["आधा लाख", ["50000"]],
    ["हज़ार रुपये", ["1000 INR"]],
    ["सिर्फ हज़ार", ["1000"]],
    ["दो लाख करोड़", ["2000000000000"]],
    ["एक लाख पचास हज़ार", ["150000"]],
    ["पांचसौ", ["500"]],
    ["पाँच सो रुपये", ["500 INR"]],
    ["चार सौ पांच सौ", ["400", "500"]],
    ["पाँच सौ एक हज़ार", ["500", "1000"]],
    ["बारह हज़ार और सात हज़ार", ["12000", "7000"]],
    ["पचास प्रतिशत", ["50 percent"]],
    ["तीन गुना", ["3 times"]],
    ["दो साल", ["2 years"]],
  ])("%s", (text, want) => {
    for (const form of ["NFC", "NFD"] as const) {
      for (const lang of both) expect(read(text.normalize(form), lang)).toEqual(want);
    }
    expect(read(text.normalize("NFD").replaceAll("\u093c", ""), "hi")).toEqual(want);
  });
});

describe("Hindi in Latin letters", () => {
  test.each([
    ["chhihattar hazaar", ["76000"]],
    ["chhihattar hazaar char sau", ["76400"]],
    ["Chihatar hajar chaar sau rupaye", ["76400 INR"]],
    ["dedh lakh", ["150000"]],
    ["dhai hazar", ["2500"]],
    ["saadhe paanch hazaar", ["5500"]],
    ["sawa lakh", ["125000"]],
    ["paune do lakh", ["175000"]],
    ["do hazaar", ["2000"]],
    ["saath hazaar", ["60000"]],
    ["do kist ke hazaar rupaye", ["2 instalments", "1000 INR"]],
    ["paanchsau", ["500"]],
    ["ek sau", ["100"]],
    ["sau rupaye", ["100 INR"]],
    ["500 aur", ["500"]],
  ])("%s", (text, want) => expect(read(text, "hi")).toEqual(want));

  test.each([
    ["ek hazaar rupaye", ["1000 INR"]],
    ["dedh hazaar", ["1500"]],
    ["pandra so rupay", ["1500 INR"]],
    ["teen hazaar chhe sau", ["3600"]],
    ["sade char hazar", ["4500"]],
  ])("%s reads the same under English", (text, want) => {
    for (const lang of both) expect(read(text, lang)).toEqual(want);
  });

  test("a few English words that look Hindi do not make a text Hindi", () => {
    expect(read("do pay the fees to me", "en")).toEqual([]);
    expect(read("teen", "en")).toEqual([]);
  });
});

describe("Hindi 1 to 99", () => {
  const byNumber = (words: typeof HINDI.words) => {
    const seen = new Set<number>();
    for (const { num } of words.values()) if (num !== undefined && Number.isInteger(num)) seen.add(num);
    return seen;
  };
  test.each([
    ["Devanagari", HINDI],
    ["Latin", HINDI_ROMAN],
  ])("%s has every number", (_, table) => {
    // Two numbers sharing a spelling would throw when the table is built.
    expect([...byNumber(table.words)].sort((a, b) => a - b)).toEqual(Array.from({ length: 100 }, (_, i) => i));
  });

  const samples: Record<number, string> = {
    6: "छह छः छे छै chhe che",
    11: "ग्यारह gyarah gyara",
    15: "पंद्रह पन्द्रह pandrah pandra",
    17: "सत्रह सतरह satrah",
    21: "इक्कीस इकीस ikkees ikkis",
    22: "बाईस बाइस baees bais",
    28: "अट्ठाईस अठ्ठाईस अठाइस atthaees athais",
    29: "उनतीस उन्तीस untees",
    33: "तैंतीस तेंतीस taintees",
    34: "चौंतीस चौतीस chauntees chautis",
    38: "अड़तीस अडतीस adtees artis",
    39: "उनतालीस उनचालीस untalis",
    43: "तैंतालीस taintalis",
    44: "चवालीस चौवालीस chavalis chawalis",
    46: "छियालीस chhiyalis",
    49: "उनचास unchaas",
    53: "तिरेपन तिरपन tirpan",
    54: "चौवन चव्वन chauvan",
    59: "उनसठ unsath",
    60: "साठ",
    66: "छियासठ chhiyasath",
    67: "सड़सठ सरसठ sadsath",
    69: "उनहत्तर unhattar",
    70: "सत्तर sattar",
    76: "छिहत्तर छियत्तर chhihattar chihattar chhihatar",
    79: "उन्यासी उनासी unyasi",
    86: "छियासी chhiyasi",
    89: "नवासी navasi nawasi",
    91: "इक्यानवे इक्यानबे ikyanve",
    96: "छियानवे chhiyanve",
    99: "निन्यानवे निन्यानबे ninyanve",
  };
  test.each(Object.entries(samples))("%s: %s", (value, spellings) => {
    for (const word of spellings.split(" ")) expect([word, read(word, "hi")]).toEqual([word, [value]]);
  });
});

describe("counts and several numbers", () => {
  test.each([
    ["12 months", ["12 months"]],
    ["12-month plan", ["12 months"]],
    ["30 days", ["30 days"]],
    ["two missed instalments", ["2 instalments"]],
    ["500 per cent", ["500 percent"]],
    ["दो किस्तों के 1000", ["2 instalments", "1000"]],
    ["एक हज़ार दो किस्तों के", ["1000", "2 instalments"]],
    ["एक सौ बीस महीने", ["120 months"]],
    // ₹500 a month: read as an amount, not as a contract of 500 months.
    ["500 महीने का", ["500"]],
    ["50% of the remaining 9 months", ["50 percent", "9 months"]],
    ["80 minus 3600, so 76,400", ["80", "3600", "76400"]],
    ["500 or 1,000", ["500", "1000"]],
    ["500, no, 1,000", ["500", "1000"]],
    ["500 times 2, so 1000", ["500", "2", "1000"]],
    ["पांच सौ दो बार यानी हज़ार", ["500", "2 times", "1000"]],
    ["76,000. 400", ["76000", "400"]],
  ])("%s", (text, want) => {
    for (const lang of both) expect(read(text, lang)).toEqual(want);
  });
});

describe("no number", () => {
  test.each([
    "haan samajh gaya",
    "haan main samajh gaya, theek hai",
    "yes I understood",
    "no",
    "नहीं",
    "हाँ, समझ गया",
    "to",
    "do",
    "so",
    "Do I have to do so?",
    "what do you want me to do",
    "it depends on that one",
    "मुझे बता दो",
    "mujhe bata do",
    "aap ke saath",
    "एक बात बताओ",
    "",
    "   ...  ₹ , - % ",
  ])("%s", (text) => {
    for (const lang of both) expect(readAmounts(text, lang)).toEqual([]);
  });
});

describe("words that are both numbers and ordinary words", () => {
  // The choice: एक, "one", दो, "do" and "saath" count only with evidence beside them, namely a
  // multiplier, a unit, a rupee word or another choice ("एक या दो"). Otherwise they are dropped.
  // The exception is एक, दो or "one" as the whole answer, where nothing else could be meant.
  test.each([
    ["एक", ["1"]],
    ["दो", ["2"]],
    ["one", ["1"]],
    ["एक या दो", ["1", "2"]],
    ["one or two", ["1", "2"]],
    ["दो महीने", ["2 months"]],
    ["one month", ["1 months"]],
    ["that one costs 500", ["500"]],
    ["500 रुपये दो", ["500 INR"]],
    ["500 दे दो", ["500"]],
    ["मुझे हज़ार दो", ["1000"]],
    ["बता दो हज़ार रुपये", ["1000 INR"]],
    ["500 ke saath 1000", ["500", "1000"]],
  ])("%s", (text, want) => expect(read(text, "hi")).toEqual(want));
});

describe("a comma inside one amount", () => {
  test.each([
    ["seventy-six thousand, four hundred", ["76400"]],
    ["seventy-six thousand, four hundred rupees after 12 months", ["76400 INR", "12 months"]],
    ["छिहत्तर हज़ार, चार सौ", ["76400"]],
    ["एक लाख, पचास हज़ार, चार सौ", ["150400"]],
    ["seventysix thousand", ["76000"]],
    ["seventysix thousand, four hundred", ["76400"]],
    ["one thousand, five hundred or six hundred", ["1000", "500", "600"]],
    ["one thousand, five hundred, six hundred", ["1000", "500", "600"]],
    ["one thousand, five hundred, or six hundred", ["1000", "500", "600"]],
    ["one thousand, no, five hundred", ["1000", "500"]],
    ["not one thousand, five hundred", ["1000", "500"]],
    ["एक हज़ार, पाँच सौ नहीं", ["1000", "500"]],
    ["one thousand rupees, five hundred", ["1000 INR", "500"]],
    ["one thousand, two instalments", ["1000", "2 instalments"]],
    ["five hundred, one thousand", ["500", "1000"]],
    ["1 thousand, 500", ["1000", "500"]],
    ["1,000, 500", ["1000", "500"]],
  ])("%s", (text, want) => {
    for (const lang of both) expect(read(text, lang)).toEqual(want);
  });
});

test("a multiplier after an unknown word is reported as unreadable, never dropped or read as 1 × 1000", () => {
  expect(readAmounts("500 xyz hazaar char sau", "hi")).toEqual([
    { value: 500, unit: "none", start: 0, end: 3, text: "500" },
    { value: 0, unit: "none", start: 4, end: 23, text: "xyz hazaar char sau", unreadable: true },
  ]);
  expect(read("a few thousand", "en")).toEqual(["?few thousand"]);
  expect(read("a couple of thousand", "en")).toEqual(["?of thousand"]);
  expect(read("कखग लाख रुपये", "hi")).toEqual(["?कखग लाख"]);
  expect(read("हज़ार हज़ार", "hi")).toEqual(["1000", "?हज़ार"]);
});

test("offsets point into the original input", () => {
  const text = "मुझे छिहत्तर हज़ार चार सौ रुपये, यानी Rs. 76,400 मिलेंगे 12 महीने में".normalize("NFD");
  const found = readAmounts(text, "hi");
  expect(found.map((a) => a.text.normalize("NFC"))).toEqual(["छिहत्तर हज़ार चार सौ".normalize("NFC"), "76,400", "12"]);
  for (const a of found) expect(text.slice(a.start, a.end)).toBe(a.text);
});

test("random mixtures never give a broken amount", () => {
  const words = `साढ़े पौने सवा half quarter and a 0 1.5 76,400 1,2 ₹ rs % सौ हज़ार lakh crore hundred thousand दो do एक one
    twenty five six या or , . - k ½ months किस्त minus saath xyz 5.5.5`.split(/\s+/);
  let seed = 7;
  const pick = () => words[(seed = (seed * 48271) % 2147483647) % words.length]!;
  for (let n = 0; n < 5000; n++) {
    const text = Array.from({ length: 8 }, pick).join(n % 3 ? " " : "");
    let end = 0;
    for (const a of readAmounts(text, "hi")) {
      expect(Number.isFinite(a.value) && a.value >= 0).toBe(true);
      expect(a.start).toBeGreaterThanOrEqual(end);
      expect(text.slice(a.start, a.end)).toBe(a.text);
      end = a.end;
    }
  }
});

test.each(["9", "1,", "1.", "a", "सौ ", "hundred ", "one hundred ", "one thousand, ", "one lakh, two thousand, ", "साढ़े ", "missed ", "76 हज़ार 400 ", "lakh crore ", " ", "-"])(
  "10,000 characters of %j is fast",
  (piece) => {
    const text = piece.repeat(Math.ceil(10_000 / piece.length));
    const began = performance.now();
    for (const a of readAmounts(text, "hi")) expect(Number.isFinite(a.value)).toBe(true);
    expect(performance.now() - began).toBeLessThan(500);
  },
);

test("दो and एक before का, पर and similar words are counts, and after a verb they are not", () => {
  const values = (text: string) => readAmounts(text, "hi").map(({ value }) => value);
  expect(values("एक का 500 तो दो का 1000")).toEqual([1, 500, 2, 1000]);
  expect(values("do pe 1000")).toEqual([2, 1000]);
  expect(values("1000 बता दो")).toEqual([1000]);
});

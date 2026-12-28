import type { CheckLang } from "@yaani/core";
import { describe, expect, test } from "vitest";
import { slipsIn } from "../lib/slips";

const marked = (said: string, lang: CheckLang, wrongAmount: number | null) => slipsIn(said, lang, wrongAmount).map(({ start, end }) => said.slice(start, end));

describe("a wrong amount is marked where the person said it", () => {
  test.each<[string, CheckLang, number, string]>([
    ["I'll get 80,000 in my account", "en", 80_000, "80,000"],
    ["I'll get ₹80,000 in my account", "en", 80_000, "₹80,000"],
    ["Rs. 700 extra", "en", 700, "Rs. 700"],
    ["No, nine thousand short", "en", 9_000, "nine thousand"],
    ["haan, pachas hazaar aayenge", "hi", 50_000, "pachas hazaar"],
    ["हाँ, अस्सी हज़ार आएँगे", "hi", 80_000, "अस्सी हज़ार"],
    ["७०० रुपये", "hi", 700, "७००"],
    ["हो, ऐंशी हजार येतील", "mr", 80_000, "ऐंशी हजार"],
    ["হ্যাঁ, ৮০,০০০ টাকা আসবে", "bn", 80_000, "৮০,০০০"],
    ["৮০ হাজার টাকা আসবে", "bn", 80_000, "৮০ হাজার"],
    ["ஆம், 80,000 ரூபாய் வரும்", "ta", 80_000, "80,000"],
  ])("%s", (said, lang, amount, words) => expect(marked(said, lang, amount)).toEqual([words]));

  test("everywhere it was said, and no other amount", () => {
    expect(marked("80,000 is the loan, so 80,000 comes, and 3,600 is the fee", "en", 80_000)).toEqual(["80,000", "80,000"]);
  });
  test("and nothing is marked if it can't be found", () => {
    // "Three thousand six hundred" in Bengali words was read by Sarvam, so code doesn't know where it is.
    expect(marked("তিন হাজার ছয়শো টাকা", "bn", 3_600)).toEqual([]);
    expect(marked("", "en", 700)).toEqual([]);
  });
});

describe("without a wrong amount", () => {
  test.each<[string, CheckLang, string]>([
    ["Yes", "en", "Yes"], ["  yes, it will cover it.  ", "en", "yes"], ["haan ji bilkul", "hi", "haan"], ["हाँ जी", "hi", "हाँ"],
    ["नहीं, कुछ नहीं देना", "hi", "नहीं"], ["हो, पुरेल", "mr", "हो"], ["হ্যাঁ, হয়ে যাবে", "bn", "হ্যাঁ"], ["હા, થઈ જશે", "gu", "હા"],
    ["ಹೌದು, ಸಾಕು", "kn", "ಹೌದು"], ["അതെ, മതി", "ml", "അതെ"], ["ହଁ, ହେବ", "od", "ହଁ"], ["ਹਾਂ, ਹੋ ਜਾਵੇਗਾ", "pa", "ਹਾਂ"], ["ஆமாம், போதும்", "ta", "ஆமாம்"], ["అవును, సరిపోతుంది", "te", "అవును"],
  ])("the yes or no that opens “%s” is marked", (said, lang, words) => expect(marked(said, lang, null)).toEqual([words]));

  test("a claim with no yes or no in front is wrong as a whole", () => {
    expect(marked(" It covers the whole fee. ", "en", null)).toEqual(["It covers the whole fee."]);
    // These only start like a yes or a no.
    expect(marked("Nothing will be short", "en", null)).toEqual(["Nothing will be short"]);
    expect(marked("होईल की पूर्ण", "mr", null)).toEqual(["होईल की पूर्ण"]);
  });
  test("an amount beside it is never marked, because it may be right", () => {
    expect(marked("Yes, 76,400 will come", "en", null)).toEqual(["Yes"]);
    expect(marked("haan 76400 aayenge", "hi", null)).toEqual(["haan"]);
    expect(marked("हाँ, छिहत्तर हज़ार चार सौ आएँगे", "hi", null)).toEqual(["हाँ"]);
    expect(marked("76,400 will come and that is enough", "en", null)).toEqual([]);
    expect(marked("ஆம், 76,400 வரும்", "ta", null)).toEqual(["ஆம்"]);
  });
});

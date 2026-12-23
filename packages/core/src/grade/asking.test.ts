import { describe, expect, test } from "vitest";
import { readAsking } from "./asking";

describe("asking instead of answering", () => {
  test.each([
    ["What happens if I pay late?", "en"], ["can I cancel early", "en"], ["what if I miss 2 payments?", "en"], ["is the interest 22%?", "en"],
    ["what is the processing fee", "en"], ["please repeat the late fee", "en"],
    ["क्या मैं इसे जल्दी बंद कर सकता हूँ", "hi"], ["ब्याज कितना है", "hi"], ["byaj kitna hai", "hi"],
    ["व्याज किती आहे", "mr"], ["मला लवकर बंद करता येईल का?", "mr"], ["उशीर झाला तर काय होईल", "mr"],
  ] as const)("%s", (text, lang) => expect(readAsking(text, lang)).toBe("question"));

  test.each([
    ["say that again", "en"], ["Can you repeat the question please?", "en"], ["pardon?", "en"], ["फिर से बताइए", "hi"], ["phir se batao", "hi"],
  ] as const)("%s only wants to hear it again", (text, lang) => expect(readAsking(text, lang)).toBe("repeat"));

  test.each([
    ["80,000", "en"], ["is it 80,000?", "en"], ["what, 80,000", "en"], ["80,000 or 76,000?", "en"], ["I don't know", "en"], ["no idea, what is it", "en"], ["yes, I understood", "en"], ["all of it", "en"],
    ["पता नहीं", "hi"], ["क्या पता", "hi"], ["अस्सी हज़ार", "hi"], ["ऐंशी हजार", "mr"], ["माहीत नाही", "mr"],
  ] as const)("%s is an answer", (text, lang) => expect(readAsking(text, lang)).toBeNull());

  test("the English of a spoken question counts too, and an amount in either makes it an answer", () => {
    expect(readAsking("उशीर झाल्यावर", "mr", "What happens when I am late?")).toBe("question");
    expect(readAsking("कितना", "hi", "How much, 80,000?")).toBeNull();
  });
});

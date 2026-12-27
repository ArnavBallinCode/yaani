import { describe, expect, test, vi } from "vitest";
import { MORE_CHECK_LANGS, type CheckVersion, type MoreCheckLang } from "@yaani/core";
import { grade, loanFixture } from "@yaani/core/server";
import { inEnglish, inFigures, readAlone } from "@/lib/in-english";
import { countNo, PLAIN, RUPEES, type PlainWords } from "@/lib/in-english-words";

const cover = loanFixture.steps.find(({ id }) => id === "check1") as { readonly first: CheckVersion };
const graded = (english: string) => grade({ question: cover.first, version: "first", isFollowUp: false, original: english, lang: "en" }).verdict;

/** A model that gives this English, and a Prism that is this sure of it. */
const reader = (english: unknown, faithful = 0.95) => ({ chat: vi.fn(async () => ({ english })), score: vi.fn(async () => ({ faithful })) as never });

describe("what code reads by itself", () => {
  test.each([
    ["bn", "৩,৬০০ টাকা"], ["gu", "૩૬૦૦ રૂપિયા"], ["kn", "₹3600"], ["ml", "3,600 രൂപ."], ["od", "୩୬୦୦ ଟଙ୍କା"], ["pa", "3600 ਰੁਪਏ"], ["ta", " 3600 "], ["te", "3600 రూపాయలు"], ["bn", "Rs. 3600"],
  ] as const)("an amount alone in %s: %s", (lang, said) => {
    const english = readAlone(said, lang)!;
    expect(english).toMatch(/^3,?600 rupees$/);
    expect(graded(english)).toBe("correct");
  });

  test("English is graded as English", () => {
    expect(graded(readAlone("No, it will be 3600 short", "ta")!)).toBe("correct");
    expect(graded(readAlone("Yes, it covers it", "ta")!)).toBe("wrong");
  });

  // "3600 rupees kuraiyadhu" says that it will NOT be short. A model once lost that "not".
  test.each([["ta", "3600 rupees kuraiyadhu"], ["ta", "1000 rupees extra katta vendam"], ["bn", "3600 taka kom porbe na"], ["te", "3600 rupayalu takkuva padavu"], ["pa", "haan ho javega"]] as const)(
    "a %s answer in English letters is never passed or guessed at: %s", (lang, said) => {
      expect(readAlone(said, lang)).toBe(said);
      expect(graded(said)).toBe("unclear");
    });

  test("a sentence in the language needs help", () => {
    expect(readAlone("না, ফি দিতে ৩,৬০০ টাকা কম পড়বে", "bn")).toBeNull();
    expect(readAlone("ஃபீஸ் கட்ட 3600 ரூபாய் குறையும்", "ta")).toBeNull();
  });
});

describe("thousands said as a word", () => {
  test.each([
    ["bn", "৭৫ হাজার টাকা"], ["gu", "75 હજાર રૂપિયા"], ["kn", "75 ಸಾವಿರ ರೂಪಾಯಿ"], ["ml", "75 ആയിരം രൂപ"], ["od", "75 ହଜାର ଟଙ୍କା"], ["pa", "75 ਹਜ਼ਾਰ ਰੁਪਏ"], ["ta", "75 ஆயிரம் ரூபாய்"], ["te", "75 వేల రూపాయలు"],
  ] as const)("%s: %s is 75,000", (lang, said) => expect(readAlone(said, lang)).toBe("75000 rupees"));

  test.each([["৭৫.৫ হাজার", "75500"], ["75 হাজার।", "75000।"], ["75 হাজার টাকা আসবে", "75000 টাকা আসবে"], ["75,000 টাকা", "75,000 টাকা"], ["হাজার টাকা", "হাজার টাকা"]])(
    "%s becomes %s", (said, figures) => expect(inFigures(said, "bn")).toBe(figures));

  test.each(["3 হাজার ছয়শো টাকা", "3 হাজার 600 টাকা", "75 হাজারের বেশি"])("%s is not taken for its first number", (said) => {
    expect(inFigures(said, "bn")).not.toMatch(/\b(?:3|75|3000|75000)\b/);
    expect(readAlone(said, "bn")).toBeNull();
  });
});

describe("the plainest answers, read without a model", () => {
  const LANGUAGES = Object.keys(PLAIN) as MoreCheckLang[];
  const rupees = (lang: MoreCheckLang) => RUPEES[lang].split("|")[0];
  const every = (kind: keyof PlainWords) => LANGUAGES.flatMap((lang) => PLAIN[lang][kind].split("|").map((words) => ({ lang, words, own: PLAIN[lang] })));
  const last = (words: string) => words.split("|").at(-1);

  test.each([
    ["short", "It will be short by 3,600 rupees."], ["extra", "3,600 rupees extra."], ["charge", "3,600 rupees charge."],
    ["pay", "3,600 rupees must be paid."], ["come", "3,600 rupees will come."],
  ] as const)("every way to say “%s”", (kind, english) => {
    for (const { lang, words } of every(kind)) {
      expect(readAlone(`3,600 ${rupees(lang)} ${words}`, lang), words).toBe(english);
      expect(readAlone(`₹3,600 ${words}।`, lang), words).toBe(english);
    }
  });

  test("words that belong together are all kept", () => {
    for (const { lang, words, own } of every("only")) {
      expect(readAlone(`3,600 ${rupees(lang)} ${words} ${last(own.come)}`, lang), words).toBe("Only 3,600 rupees will come.");
      expect(readAlone(`${words} 3,600 ${rupees(lang)} ${last(own.come)}`, lang), words).toBe("Only 3,600 rupees will come.");
    }
    for (const { lang, words, own } of every("extra")) {
      expect(readAlone(`1,000 ${rupees(lang)} ${words} ${last(own.pay)}`, lang), words).toBe("1,000 rupees extra must be paid.");
      expect(readAlone(`1,000 ${rupees(lang)} ${words} ${last(own.charge)} ${last(own.pay)}`, lang), words).toBe("1,000 rupees extra charge must be paid.");
    }
    for (const { lang, words, own } of every("no")) expect(readAlone(`${words}, 3,600 ${rupees(lang)} ${last(own.short)}`, lang), words).toBe("No, it will be short by 3,600 rupees.");
    for (const { lang, words, own } of every("me")) expect(readAlone(`${words} 1,000 ${rupees(lang)} ${last(own.charge)} ${last(own.pay)}`, lang), words).toBe("1,000 rupees charge must be paid.");
  });

  test("one more word, a question or a second amount is not read by code", () => {
    for (const kind of ["short", "extra", "charge", "pay", "come"] as const) for (const { lang, words, own } of every(kind)) {
      const plain = `3,600 ${rupees(lang)} ${words}`;
      const no = own.no.split("|")[0];
      for (const said of [`${plain} ${no}`, `${plain}?`, `${plain} 500`, `${plain}, ${plain}`, `${no} ${no} ${plain}`]) expect(readAlone(said, lang), said).toBeNull();
    }
  });

  test.each([
    ["bn", "৩,৬০০ টাকা কম পড়বে না"], ["gu", "3,600 રૂપિયા ઓછા નહીં પડે"], ["kn", "3,600 ರೂಪಾಯಿ ಕಡಿಮೆ ಬೀಳಲ್ಲ"], ["ml", "3,600 രൂപ കുറയില്ല"], ["od", "3,600 ଟଙ୍କା କମ୍ ପଡ଼ିବ ନାହିଁ"], ["pa", "3,600 ਰੁਪਏ ਘੱਟ ਨਹੀਂ ਪੈਣਗੇ"], ["ta", "3,600 ரூபாய் குறையாது"], ["te", "3,600 రూపాయలు తగ్గవు"],
    ["bn", "হয়তো ৩,৬০০ টাকা কম পড়বে"], ["te", "బహుశా 3,600 రూపాయలు తక్కువ"], ["ta", "1,000 ரூபாய் கூடுதலா கட்ட வேண்டாம்"], ["gu", "મિત્ર કહે છે 1000 રૂપિયા લાગશે"],
  ] as const)("%s: %s says something else", (lang, said) => expect(readAlone(said, lang)).toBeNull());
});

describe("putting an answer into English", () => {
  const SAID = "না, ৩,৬০০ টাকা কম পড়বে";
  const ENGLISH = "No, it will be short by 3,600 rupees.";

  test("keeps a faithful reading", async () => {
    const sarvam = reader(ENGLISH);
    expect(await inEnglish(sarvam, SAID, "bn")).toBe(ENGLISH);
    expect(graded(ENGLISH)).toBe("correct");
    expect(sarvam.chat).toHaveBeenCalledTimes(1);
    expect(sarvam.score).toHaveBeenCalledTimes(1);
  });

  test.each([
    ["another amount", "No, it will be short by 4,600 rupees."],
    ["no amount", "No, it will be short."],
    ["an extra amount", "No, it will be short by 3,600 rupees out of 80,000 rupees."],
    ["a lost no", "It will be short by 3,600 rupees."],
    ["an added not", "No, it will not be short by 3,600 rupees."],
    ["nothing", ""],
    ["something that is not text", 3600],
  ])("refuses a reading with %s, without asking Prism", async (_, english) => {
    const sarvam = reader(english);
    expect(await inEnglish(sarvam, SAID, "bn")).toBeNull();
    expect(sarvam.score).not.toHaveBeenCalled();
  });

  test("refuses a reading that Prism doubts", async () => {
    expect(await inEnglish(reader(ENGLISH, 0.79), SAID, "bn")).toBeNull();
    expect(await inEnglish({ ...reader(ENGLISH), score: vi.fn(async () => ({})) as never }, SAID, "bn")).toBeNull();
  });

  test("does not ask Prism about hearing the question again, which can't pass anyone or count against them", async () => {
    const sarvam = reader("Please say that again.", 0);
    expect(await inEnglish(sarvam, "আবার বলুন", "bn")).toBe("Please say that again.");
    expect(sarvam.score).not.toHaveBeenCalled();
  });

  test("refuses an amount said in words, because only code may read an amount", async () => {
    expect(await inEnglish(reader("It will be short by 3,600 rupees."), "তিন হাজার ছয়শো টাকা কম পড়বে", "bn")).toBeNull();
  });

  test("does not ask about words that it cannot check", async () => {
    const sarvam = reader("It will be short by 3,600 rupees.");
    expect(await inEnglish(sarvam, "3600 ரூபாய் kuraiyadhu", "ta")).toBeNull();
    expect(sarvam.chat).not.toHaveBeenCalled();
    expect(await inEnglish(sarvam, "loan fee 3,600 ரூபாய் குறையும்", "ta")).toBe("It will be short by 3,600 rupees.");
  });

  test("shows the model the person's own amount, and never one of ours", async () => {
    const sarvam = reader(ENGLISH);
    await inEnglish(sarvam, SAID, "bn");
    const [system] = sarvam.chat.mock.calls[0] as unknown as [string];
    expect(system.match(/\d[\d,]*/g)!.every((digits) => digits.replace(/,$/, "") === "3,600")).toBe(true);
    await inEnglish(sarvam, "কম পড়বে", "bn");
    expect((sarvam.chat.mock.calls[1] as unknown as [string])[0]).not.toMatch(/\d/);
  });
});

describe("an answer with two amounts", () => {
  const SAID = "ফি বাবদ ৩,৬০০ টাকা কেটে নেবে, তাই অ্যাকাউন্টে আসবে শুধু ৭৬,৪০০ টাকা";
  const ENGLISH = "3,600 rupees will be cut as the fee, so only 76,400 rupees will come into the account.";
  const LEFT_OPEN = "N rupees will be cut as the fee, so only N rupees will come into the account.";

  test("the examples hold no amount that could be copied into the wrong place", async () => {
    const sarvam = reader(ENGLISH);
    expect(await inEnglish(sarvam, SAID, "bn")).toBe(ENGLISH);
    expect(graded(ENGLISH)).toBe("correct");
    const [system, user] = sarvam.chat.mock.calls[0] as unknown as [string, string];
    expect(system).toContain("N rupees will be cut as the fee.");
    expect(system).not.toMatch(/\d/);
    expect(JSON.parse(user).amounts).toEqual(["3,600", "76,400"]);
  });

  test("a gap that the model leaves gets one more try", async () => {
    const sarvam = reader(ENGLISH);
    sarvam.chat.mockResolvedValueOnce({ english: LEFT_OPEN });
    expect(await inEnglish(sarvam, SAID, "bn")).toBe(ENGLISH);
    expect(JSON.parse((sarvam.chat.mock.calls[1] as unknown as [string, string])[1]).draft).toBe(LEFT_OPEN);
  });

  test("a gap that stays is never passed on", async () => {
    const sarvam = reader(LEFT_OPEN);
    expect(await inEnglish(sarvam, SAID, "bn")).toBeNull();
    expect(sarvam.chat).toHaveBeenCalledTimes(2);
  });

  test("an amount that the model leaves out gets one more try, and is named", async () => {
    const sarvam = reader(ENGLISH);
    sarvam.chat.mockResolvedValueOnce({ english: "Only 76,400 rupees will come into the account." });
    expect(await inEnglish(sarvam, SAID, "bn")).toBe(ENGLISH);
    const { draft, problem } = JSON.parse((sarvam.chat.mock.calls[1] as unknown as [string, string])[1]);
    expect(draft).toBe("Only 76,400 rupees will come into the account.");
    expect(problem).toContain("3,600");
    expect(problem).not.toContain("76,400");
  });

  test("an amount that stays out is never passed on", async () => {
    const sarvam = reader("Only 76,400 rupees will come into the account.");
    expect(await inEnglish(sarvam, SAID, "bn")).toBeNull();
    expect(sarvam.chat).toHaveBeenCalledTimes(2);
    expect(sarvam.score).not.toHaveBeenCalled();
  });

  test("a second try goes through every check again", async () => {
    const lost = reader("No, 3,600 rupees will be cut as the fee, so only 76,400 rupees will come into the account.");
    lost.chat.mockResolvedValueOnce({ english: "Only 76,400 rupees will come into the account." });
    expect(await inEnglish(lost, SAID, "bn")).toBeNull();
    const doubted = reader(ENGLISH, 0.79);
    doubted.chat.mockResolvedValueOnce({ english: "Only 76,400 rupees will come into the account." });
    expect(await inEnglish(doubted, SAID, "bn")).toBeNull();
  });

  // A hint about the "not" could push the model into saying the opposite.
  test("a wrong not is thrown away without another try", async () => {
    const sarvam = reader("3,600 rupees will not be cut as the fee, so only 76,400 rupees will come into the account.");
    expect(await inEnglish(sarvam, SAID, "bn")).toBeNull();
    expect(sarvam.chat).toHaveBeenCalledTimes(1);
  });

  test("the x of a sum is not a word in another language", async () => {
    const sarvam = reader("500 x 2 means 1000 rupees.");
    expect(await inEnglish(sarvam, "500 x 2 అంటే 1000 రూపాయలు", "te")).toBe("500 x 2 means 1000 rupees.");
  });

  test("the same two amounts the wrong way round do not pass", () => {
    expect(graded("76,400 rupees will be cut as the fee, so only 3,600 rupees will come into the account.")).not.toBe("correct");
    expect(graded("3,600 rupees will come into the account, because 76,400 rupees will be cut as the fee.")).not.toBe("correct");
  });
});

describe("counting every no and not", () => {
  test.each([
    ["bn", "কম পড়বে না", 1], ["bn", "কম পড়বেনা", 1], ["bn", "না, হবে না", 2], ["bn", "কম পড়বে", 0],
    ["gu", "ઓછા નહીં પડે", 1], ["gu", "ઓછા પડશે", 0], ["kn", "ಕಡಿಮೆ ಆಗಲ್ಲ", 1], ["kn", "ಎಲ್ಲ ಹಣ ಬರುತ್ತೆ", 0], ["kn", "ಸಾಕಾಗದು", 1],
    ["ml", "കുറവ് വരില്ല", 1], ["ml", "കൊടുക്കണ്ട", 1], ["ml", "നല്ല കാര്യം", 0], ["ml", "രണ്ട് തവണ", 0],
    ["od", "କମ୍ ପଡ଼ିବ ନାହିଁ", 1], ["od", "ଜାଣିନି", 1], ["od", "କମ୍ ପଡ଼ିବ", 0], ["pa", "ਘੱਟ ਨਹੀਂ ਪੈਣਗੇ", 1], ["pa", "ਘੱਟ ਪੈਣਗੇ", 0],
    ["ta", "குறையாது", 1], ["ta", "கட்ட வேண்டாம்", 1], ["ta", "குறையும்", 0], ["te", "తక్కువ పడవు", 1], ["te", "సరిపోదు", 1], ["te", "ముందు కట్టాలి", 0], ["te", "రెండు వాయిదాలు", 0],
  ] as const)("%s: %s", (lang, said, count) => expect(countNo(said, lang)).toBe(count));

  test("covers every newer language", () => {
    for (const lang of MORE_CHECK_LANGS) expect(countNo("no, not", lang)).toBe(2);
  });
});

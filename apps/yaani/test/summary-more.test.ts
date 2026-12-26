import { describe, expect, test, vi } from "vitest";
import { createSarvam, SarvamError, translatorsFor, type Sarvam } from "@/lib/sarvam";
import type { Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { line, speakLine } from "@/lib/summary";
import { digitsHold } from "@/lib/summary-digits";
import { translateMore } from "@/lib/summary-more";
import { summaryText } from "@/lib/summary-text";
import { moreText } from "@/lib/summary-text-more";
import { dirOf, hasVoice, MORE_LANGS, READ_LANGS, SUMMARY_LANGS, type MoreLang } from "@/lib/summary-view";

const FEE = { title: "Fee to leave", text: "You pay Rs. 999 if you leave within 12 months." };
const RENEW = { title: "Renews by itself", text: "You keep paying every month until you cancel." };
const TAMIL: Record<string, string> = {
  [FEE.title]: "விலகும் கட்டணம்",
  [FEE.text]: "12 மாதங்களுக்குள் விலகினால் நீங்கள் ரூ. 999 செலுத்த வேண்டும்.",
  [RENEW.title]: "தானாகப் புதுப்பிக்கப்படும்",
  [RENEW.text]: "ரத்து செய்யும் வரை ஒவ்வொரு மாதமும் பணம் செலுத்துவீர்கள்.",
};

function setup({ says = (text: string) => TAMIL[text] ?? "", same = 0.9, down = "" }: { says?: (text: string) => string; same?: number; down?: "" | "translate" | "score" } = {}) {
  const asked: [string, MoreLang][] = [];
  const spoken: [string, string][] = [];
  const sarvam = {
    translate: async (text: string, lang: MoreLang) => {
      if (down === "translate") throw new SarvamError("timeout");
      asked.push([text, lang]);
      return says(text);
    },
    score: async (_: unknown, questions: object) => {
      if (down === "score") throw new SarvamError("busy");
      return Object.fromEntries(Object.keys(questions).map((name) => [name, same]));
    },
    speak: async (text: string, lang: string) => (spoken.push([text, lang]), new Uint8Array([1])),
  } as unknown as Sarvam;
  const deps: Deps = { db: memoryStore(), sarvam, now: () => Date.parse("2026-12-27T10:00:00Z") };
  return { deps, asked, spoken };
}
const english = (...points: { title: string; text: string }[]) => points.map(({ title, text }) => line("en", title, text));

describe("a summary in one of the languages made on request", () => {
  test("translates the lines this server wrote, and each can be spoken", async () => {
    const { deps, asked, spoken } = setup();
    const { lines, models } = await translateMore(deps, { lang: "ta", lines: english(FEE, RENEW) });
    expect(models).toEqual(["sarvam-translate:v1", "mayura:v1"]);
    expect(lines).toMatchObject([{ title: TAMIL[FEE.title], text: "12 மாதங்களுக்குள் விலகினால் நீங்கள் ரூ. 999 செலுத்த வேண்டும்." }, { title: TAMIL[RENEW.title] }]);
    expect(asked.map(([, lang]) => lang)).toEqual(["ta", "ta", "ta", "ta"]);
    await speakLine(deps, { lang: "ta", ...lines[0] });
    expect(spoken).toEqual([[`${TAMIL[FEE.title]}. ${TAMIL[FEE.text]}`, "ta"]]);
  });

  test("a second model repairs just the missing line, preserving its position and voice signature", async () => {
    const { deps, spoken } = setup();
    const calls: string[] = [];
    deps.sarvam.translate = async (text, lang, model) => {
      expect(lang).toBe("ta");
      calls.push(model!);
      if (model === "sarvam-translate:v1" && text === FEE.text) return TAMIL[text]!.replace("999", "9999");
      return TAMIL[text]!;
    };
    const { lines, models } = await translateMore(deps, { lang: "ta", lines: english(FEE, RENEW) });
    expect(calls).toEqual(["sarvam-translate:v1", "sarvam-translate:v1", ...Array(4).fill("mayura:v1")]);
    expect(models).toEqual(["mayura:v1", "mayura:v1"]);
    expect(lines).toMatchObject([{ text: TAMIL[FEE.text] }, { text: TAMIL[RENEW.text] }]);
    expect((await deps.db.get("spend/2026-12-27/summaries"))?.value).toBe(9);
    await speakLine(deps, { lang: "ta", ...lines[0] });
    expect(spoken).toHaveLength(1);
  });

  test.each(["title", "text", "both attempts"])("a Tamil fee cannot turn into interest in the %s", async fault => {
    const { deps } = setup({ same: 1 });
    const closing = { title: "Early closure charge", text: "If you repay early, they charge 4% of the remaining principal." };
    const verified = { title: "முன்கூட்டியே முடிக்கும் கட்டணம்", text: "முன்கூட்டியே செலுத்தினால் மீதமுள்ள அசலில் 4% கட்டணம் செலுத்த வேண்டும்." };
    const checked = vi.spyOn(deps.sarvam, "score");
    deps.sarvam.translate = async (source, _lang, model) => {
      const key = source === closing.title ? "title" : "text";
      if (fault === "both attempts" || (model === "sarvam-translate:v1" && key === fault))
        return verified[key].replace("கட்டணம்", "வட்டி");
      return verified[key];
    };
    const result = await translateMore(deps, { lang: "ta", lines: english(closing) });
    if (fault === "both attempts") {
      expect(result).toEqual({ lines: [null], models: [null] });
      expect(checked).toHaveBeenCalledTimes(0);
    } else {
      expect(result.models).toEqual(["mayura:v1"]);
      expect(result.lines[0]).toMatchObject(verified);
      expect(checked).toHaveBeenCalledTimes(1);
      await speakLine(deps, { lang: "ta", ...result.lines[0] });
    }
  });

  test("both retry directions respect the original slots in a mixed batch", async () => {
    const { deps } = setup();
    deps.sarvam.translate = async (text, _lang, model) => {
      if (model === "mayura:v1" && text === RENEW.title) return "English only";
      if (model === "sarvam-translate:v1" && text === FEE.text) return TAMIL[text]!.replace("999", "99");
      return TAMIL[text]!;
    };
    const { lines, models } = await translateMore(deps, { lang: "ta", lines: english(RENEW, FEE) });
    expect(models).toEqual(["sarvam-translate:v1", "mayura:v1"]);
    expect(lines.map(entry => entry?.text)).toEqual([TAMIL[RENEW.text], TAMIL[FEE.text]]);
    expect((await deps.db.get("spend/2026-12-27/summaries"))?.value).toBe(12);
  });

  test.each(MORE_LANGS)("the model plan for %s uses digits in the title or sentence", lang => {
    const formalOnly = ["as", "mai", "ur"].includes(lang);
    const fee = translatorsFor(lang, FEE.text);
    expect(fee.first).toBe("sarvam-translate:v1");
    expect(fee.second).toBe(formalOnly ? undefined : "mayura:v1");
    expect(translatorsFor(lang, "२% fee. You pay a fee.")).toEqual(fee);
    expect(translatorsFor(lang, RENEW.text).first).toBe(formalOnly ? "sarvam-translate:v1" : "mayura:v1");
  });

  test("a second translation still has to pass the meaning check", async () => {
    const { deps, asked } = setup({ same: 0.1 });
    expect(await translateMore(deps, { lang: "ta", lines: english(FEE) })).toEqual({ lines: [null], models: [null] });
    expect(asked).toHaveLength(4);
  });

  test("a failed second service preserves other checked lines and reports a complete outage", async () => {
    const { deps } = setup();
    deps.sarvam.translate = async (text, _lang, model) => {
      if (model === "mayura:v1" && text === FEE.title) throw new SarvamError("busy");
      return text === FEE.title ? "English only" : TAMIL[text]!;
    };
    const partial = await translateMore(deps, { lang: "ta", lines: english(FEE, RENEW) });
    expect(partial.lines).toMatchObject([null, { text: TAMIL[RENEW.text] }]);
    await expect(translateMore(deps, { lang: "ta", lines: english(FEE) })).rejects.toMatchObject({ code: "summary_unavailable" });
  });

  test.each(["as", "mai", "ur"])("a rejected formal translation in %s is never repeated", async lang => {
    const { deps, asked } = setup({ says: () => "English only" });
    expect(await translateMore(deps, { lang, lines: english(FEE) })).toEqual({ lines: [null], models: [null] });
    expect(asked).toHaveLength(2);
  });

  test("if there is no room for a second pass, keep the other validated line", async () => {
    const { deps, asked } = setup({ says: text => text === FEE.title ? "English only" : TAMIL[text]! });
    const cap = Number(process.env.YAANI_DAILY_SUMMARY_CALLS || 3_000);
    await deps.db.put("spend/2026-12-27/summaries", cap - 6, null);
    const { lines, models } = await translateMore(deps, { lang: "ta", lines: english(FEE, RENEW) });
    expect(asked).toHaveLength(4);
    expect(models).toEqual([null, "mayura:v1"]);
    expect(lines).toMatchObject([null, { text: TAMIL[RENEW.text] }]);
  });

  test.each([
    ["changes an amount", TAMIL[FEE.text]!.replace("999", "9,999")],
    ["loses an amount", TAMIL[FEE.text]!.replace("999", "")],
    ["adds a number", `${TAMIL[FEE.text]} 30`],
    ["was left in English", FEE.text],
    ["is in another script", "12 महीने में छोड़ने पर 999 रुपये देने होंगे।"],
    ["is empty", ""],
  ])("a line that %s is not shown, and the others still are", async (_, text) => {
    const { deps } = setup({ says: (said) => (said === FEE.text ? text : TAMIL[said]!) });
    const { lines } = await translateMore(deps, { lang: "ta", lines: english(FEE, RENEW) });
    expect(lines).toMatchObject([null, { title: TAMIL[RENEW.title] }]);
  });

  test.each([
    ["as", "12 মাহৰ ভিতৰত এৰিলে আপুনি 999 টকা দিব লাগিব।", true],
    ["as", "12 মাসের মধ্যে ছাড়লে আপনাকে 999 টাকা দিতে হবে।", false],
    ["mai", "12 महीनाक भीतर छोड़लापर अहाँकेँ 999 टाका देबय पड़त।", true],
    ["ur", "12 مہینوں کے اندر چھوڑنے پر آپ کو 999 روپے دینے ہوں گے۔", true],
    ["ur", "12 महीने में छोड़ने पर 999 रुपये देने होंगे।", false],
  ])("%s is told apart from its neighbours: %s", async (lang, text, ok) => {
    const { deps } = setup({ says: () => text });
    // The title has no numbers of its own, so the numbers are only in the text here.
    const point = { title: FEE.text, text: FEE.text };
    const { lines } = await translateMore(deps, { lang, lines: english(point) });
    expect(lines[0] !== null).toBe(ok);
  });

  test("a language Sarvam has no voice for is never sent to be spoken", async () => {
    const { deps, spoken } = setup();
    expect(MORE_LANGS.filter((lang) => !hasVoice(lang))).toEqual(["as", "mai", "ur"]);
    for (const lang of ["as", "mai", "ur"] as const) await expect(speakLine(deps, { lang, ...line(lang, "a", "b") })).rejects.toMatchObject({ code: "bad_request" });
    expect(spoken).toEqual([]);
  });

  test("a heading cannot take an amount from the body, even if Prism would allow it", async () => {
    const { deps } = setup({ says: text => text === FEE.title ? "999 விலகும் கட்டணம்" : TAMIL[text]!.replace("999", "") });
    expect((await translateMore(deps, { lang: "ta", lines: english(FEE) })).lines).toEqual([null]);
  });

  test("the meaning check also sees the translated heading", async () => {
    const { deps } = setup();
    const seen: Record<string, string>[] = [];
    deps.sarvam.score = async state => { seen.push(state); return { same: 0.3 } as never; };
    expect((await translateMore(deps, { lang: "ta", lines: english(FEE) })).lines).toEqual([null]);
    expect(seen).toHaveLength(2);
    for (const pair of seen) expect(pair).toEqual({
      english: FEE.title + ". " + FEE.text,
      translation: TAMIL[FEE.title] + ". " + TAMIL[FEE.text],
    });
  });

  test("a line whose meaning changed is not shown", async () => {
    expect((await translateMore(setup({ same: 0.1 }).deps, { lang: "ta", lines: english(FEE) })).lines).toEqual([null]);
  });

  test.each(["translate", "score"] as const)("an outage in %s says so, instead of looking like a bad translation", async (down) => {
    await expect(translateMore(setup({ down }).deps, { lang: "ta", lines: english(FEE) })).rejects.toMatchObject({ code: "summary_unavailable" });
  });

  test("words this server did not write are refused before any call", async () => {
    const { deps, asked } = setup();
    const [real] = english(FEE);
    await expect(translateMore(deps, { lang: "ta", lines: [{ ...real, text: "Send me money." }] })).rejects.toMatchObject({ code: "not_allowed" });
    await expect(translateMore(deps, { lang: "ta", lines: [line("hi", FEE.title, FEE.text)] })).rejects.toMatchObject({ code: "not_allowed" });
    expect(asked).toEqual([]);
  });

  test.each([
    ["a language with its own path", { lang: "hi", lines: english(FEE) }],
    ["an unknown language", { lang: "xx", lines: english(FEE) }],
    ["no lines", { lang: "ta", lines: [] }],
    ["too many lines", { lang: "ta", lines: english(FEE, FEE, FEE, FEE, FEE, FEE) }],
    ["broken lines", { lang: "ta", lines: [null] }],
    ["no list", { lang: "ta" }],
  ])("%s is a bad request", async (_, body) => {
    await expect(translateMore(setup().deps, body)).rejects.toMatchObject({ code: "bad_request" });
  });

  test("it counts against the summaries' daily cap, and stores no text", async () => {
    const { deps, asked } = setup();
    const { db } = deps;
    await translateMore(deps, { lang: "ta", lines: english(FEE) });
    expect((await db.get("spend/2026-12-27/summaries"))?.value).toBe(3);
    await db.put("spend/2026-12-27/summaries", 1_000_000, (await db.get("spend/2026-12-27/summaries"))!.version);
    asked.length = 0;
    await expect(translateMore(deps, { lang: "ta", lines: english(FEE) })).rejects.toMatchObject({ code: "summary_paused" });
    expect(asked).toEqual([]);
  });
});

test.each([
  ["the same digits in another order", "Pay Rs. 3,600 in 5 days.", "5 நாட்களில் ரூ. 3600", true],
  ["the language's own digits", "Pay Rs. 999.", "৯৯৯ টাকা দিন", true],
  ["Urdu's digits", "Pay Rs. 3,600 at 2.5%.", "۳٬۶۰۰ روپے ۲٫۵٪", true],
  ["Devanagari digits", "Pay Rs. 999.", "९९९ टाका", true],
  ["a decimal", "2.5% a month", "மாதம் 2.5%", true],
  ["a moved decimal point", "2.5% a month", "மாதம் 25%", false],
  ["a percentage turned into rupees", "2% a month", "மாதம் ₹2", false],
  ["amount and percent swapped", "Pay ₹500 or 5%.", "₹5 அல்லது 500% செலுத்தவும்", false],
  ["a percentage moved to the duration", "Pay 3% over 12 months.", "3 மாதங்களில் 12% செலுத்தவும்", false],
  ["a percent becomes an amount twice", "Pay ₹5 or 5%.", "₹5 அல்லது ₹5 செலுத்தவும்", false],
  ["a second symbol on one amount", "Pay ₹500", "₹500% செலுத்தவும்", false],
  ["an unexpected script", "You cannot leave", "கட்டணம் ５", false],
  ["very large unequal integers", "Code 99999999999999998", "குறியீடு 99999999999999999", false],
  ["zeros after decimal", "Rate 2.50%.", "வீதம் 02.5%", true],
  ["one of two equal numbers lost", "Rs. 500 now and Rs. 500 later", "இப்போது ரூ. 500", false],
  ["an amount in words, which code cannot follow", "Pay five hundred rupees.", "ஐநூறு ரூபாய்", false],
  ["a sum in lakh, which code cannot follow", "Pay Rs. 5 lakh.", "ரூ. 5 லட்சம்", false],
  ["no numbers at all", "You cannot leave.", "நீங்கள் விலக முடியாது", true],
])("numbers: %s", (_, source, said, ok) => {
  expect(digitsHold(said, source)).toBe(ok);
});

test("Mayura and Bulbul are asked in the chosen language, with Sarvam's own code for it", async () => {
  const sent: { url: string; body: Record<string, unknown> }[] = [];
  const send = (async (url: string, init: RequestInit) => {
    sent.push({ url, body: JSON.parse(String(init.body)) as Record<string, unknown> });
    return Response.json({ translated_text: " ନମସ୍କାର ", audios: ["AQ=="] });
  }) as unknown as typeof fetch;
  const sarvam = createSarvam({ key: "k", fetch: send });
  expect(await sarvam.translate("Hello", "od")).toBe("ନମସ୍କାର");
  await sarvam.speak("ନମସ୍କାର", "od");
  expect(sent[0]).toMatchObject({ url: "https://api.sarvam.ai/translate", body: { input: "Hello", source_language_code: "en-IN", target_language_code: "od-IN", model: "mayura:v1", numerals_format: "international" } });
  expect(sent[1]!.body).toMatchObject({ target_language_code: "od-IN", speaker: "ipsita_or_customer" });
  // Mayura does not know these three. Sarvam Translate does, and only in its formal style.
  for (const lang of ["as", "mai", "ur"] as const) await sarvam.translate("Hello", lang);
  expect(sent.slice(2).map(({ body }) => [body.target_language_code, body.model, body.mode])).toEqual(["as", "mai", "ur"].map((lang) => [`${lang}-IN`, "sarvam-translate:v1", "formal"]));
  await sarvam.translate("Hello", "od", "sarvam-translate:v1");
  expect(sent.at(-1)!.body).toMatchObject({
    target_language_code: "od-IN", mode: "formal", model: "sarvam-translate:v1", numerals_format: "international",
  });
});

test("a translation that did not come back is a failure, never an empty line", async () => {
  const send = (async () => Response.json({})) as unknown as typeof fetch;
  await expect(createSarvam({ key: "k", fetch: send }).translate("Hello", "ta")).rejects.toMatchObject({ code: "failed" });
});

describe("the panel's own words", () => {
  const flat = (value: unknown, path = ""): [string, string][] =>
    typeof value === "string" ? [[path, value]] : Object.entries(value as object).flatMap(([key, next]) => flat(next, `${path}.${key}`));
  const SCRIPT: Record<MoreLang, RegExp> = {
    bn: /\p{Script=Bengali}/u, gu: /\p{Script=Gujarati}/u, kn: /\p{Script=Kannada}/u, ml: /\p{Script=Malayalam}/u,
    od: /\p{Script=Oriya}/u, pa: /\p{Script=Gurmukhi}/u, ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u,
    as: /\p{Script=Bengali}/u, mai: /\p{Script=Devanagari}/u, ur: /\p{Script=Arabic}/u,
  };

  test("thirteen Indian languages and English can be read", () => {
    expect(READ_LANGS).toEqual([...SUMMARY_LANGS, ...MORE_LANGS]);
    expect(new Set(READ_LANGS).size).toBe(14);
  });

  test.each(MORE_LANGS)("%s has every phrase, in its own script and no other, with its blanks kept", (lang) => {
    const theirs = new Map(flat(moreText[lang]));
    const others = Object.values(SCRIPT).filter((script) => script.source !== SCRIPT[lang].source);
    for (const [path, words] of flat(summaryText.en)) {
      const said = theirs.get(path);
      expect(said, path).toMatch(SCRIPT[lang]);
      expect(others.some((script) => script.test(said!.replace(/[।॥]/g, ""))), path).toBe(false);
      expect(said!.includes("{n}"), path).toBe(words.includes("{n}"));
    }
  });

  test("Assamese and Bengali each use their own letter for r", () => {
    expect(JSON.stringify(moreText.as)).not.toMatch(/\u09b0/);
    expect(JSON.stringify(moreText.bn)).not.toMatch(/\u09f0/);
  });

  test("a language without a voice says so, and only Urdu runs right to left", () => {
    for (const lang of MORE_LANGS) expect(Boolean(moreText[lang].noVoice), lang).toBe(!hasVoice(lang));
    expect(READ_LANGS.filter((lang) => dirOf(lang) === "rtl")).toEqual(["ur"]);
  });
});

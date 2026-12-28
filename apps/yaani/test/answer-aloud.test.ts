// Somebody who listens must hear a reply to every question, even when the paper does not have the answer.
import { expect, test } from "vitest";
import { LANGS, MORE_CHECK_LANGS, publicDocs } from "@yaani/core";
import { aloud, askInSession, askPage } from "@/lib/ask";
import { checkWords } from "@/lib/check-words";
import { SAMPLE_PAPER } from "@/lib/compare-text";
import { fromOtherPaper } from "@/lib/other-paper";
import type { Sarvam } from "@/lib/sarvam";
import { start, type Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";
import { speakLine } from "@/lib/summary";

const LOAN = publicDocs["udaan-loan-v1"].terms;
const FEE = /[^.\n]*processing fee of Rs\. 3,600[^.\n]*\./.exec(LOAN)![0].trim();

/** Sarvam finds these lines and, unless told otherwise, can't explain them. */
function setup(quotes: readonly string[] = []) {
  const said: string[] = [];
  let chats = 0;
  const sarvam = {
    pick: async () => ({}),
    chat: async () => (chats++, { quotes }),
    score: async (_: unknown, questions: object) => Object.fromEntries(Object.keys(questions).map((name) => [name, name === "supported" ? 0.1 : 0.9])),
    speak: async (text: string) => (said.push(text), new Uint8Array([1])),
  } as unknown as Sarvam;
  const deps: Deps = { db: memoryStore(), sarvam, now: () => Date.parse("2026-12-28T10:00:00Z") };
  return { deps, said, chats: () => chats };
}

test("an answer that isn't in the paper is said aloud too, in the person's language", async () => {
  for (const [lang, question, words] of [["en", "Do I get a free watch?", "I couldn't find this in the terms"], ["hi", "क्या घड़ी मुफ़्त मिलेगी?", "ये बात मुझे शर्तों में नहीं मिली"], ["mr", "घड्याळ फुकट मिळेल का?", "हे मला अटींमध्ये सापडलं नाही"]] as const) {
    const { deps, said } = setup();
    const asked = await askPage(deps, { text: SAMPLE_PAPER, question, lang });
    expect(asked).toMatchObject({ outcome: "not_found", line: null });
    await speakLine(deps, { lang, ...asked.say! });
    expect(said[0]).toContain(words);
  }
});
test("a line that it can't explain is pointed out aloud", async () => {
  const { deps, said } = setup([FEE]);
  const asked = await askPage(deps, { text: LOAN, question: "Is there any fee?", lang: "en" });
  expect(asked).toMatchObject({ outcome: "line_only", quotes: [FEE], line: null });
  await speakLine(deps, { lang: "en", ...asked.say! });
  expect(said[0]).toContain("This is the part that seems to answer it");
});
test("the check on a website speaks these replies as well", async () => {
  const { deps } = setup();
  const view = await start(deps, { sitekey: "demo_loan", docId: "udaan-loan-v1", lang: "hi", parent: "https://udaan-sample-finance.netlify.app" });
  const asked = await askInSession(deps, view.id, { question: "क्या घड़ी मुफ़्त मिलेगी?" });
  expect(asked.line).toBeNull();
  await expect(speakLine(deps, { lang: "hi", ...asked.say! })).resolves.toBeInstanceOf(Uint8Array);
});
test("every language says exactly what is on the screen", async () => {
  const flat = (text: string) => text.replace(/[.।\s]+/g, " ").trim();
  for (const lang of [...LANGS, ...MORE_CHECK_LANGS]) {
    const words = (await checkWords(lang)).ask;
    for (const outcome of ["line_only", "question_open", "wait", "not_found"] as const) {
      const { say } = await aloud({ question: "?", quotes: [], line: null, outcome }, lang);
      expect(flat(`${say!.title}. ${say!.text}`), `${lang} ${outcome}`).toBe(flat(words[outcome]));
      expect(say!.title && say!.text).toBeTruthy();
    }
  }
});

/** What a tester asked aloud about our sample policy, on 28 December. */
const HEARD = ["What are the charges for closing the loan early?", "What is the penalty for a late EMI?", "Will I receive the NOC and original documents after the loan ends?"];

test("a loan question about a policy hears that this is a policy, with no model call", async () => {
  for (const question of HEARD) {
    const { deps, said, chats } = setup();
    const asked = await askPage(deps, { text: SAMPLE_PAPER, question, lang: "en" });
    expect(asked, question).toMatchObject({ outcome: "clarify", quotes: [] });
    expect(asked.line!.text).toContain("This paper is a policy, not a loan");
    expect(asked.choices).toHaveLength(2);
    expect(chats()).toBe(0);
    await speakLine(deps, { lang: "en", ...asked.line! });
    expect(said[0]).toContain("not a loan");
  }
});
test("it works in Hindi, Hinglish and Marathi", () => {
  for (const [question, lang, words] of [["लोन जल्दी बंद करने का चार्ज कितना है?", "hi", "लोन का नहीं"], ["EMI late hone par penalty kitni hai?", "hi", "लोन का नहीं"], ["loan khatam hone ke baad NOC milega?", "hi", "लोन का नहीं"], ["कर्ज लवकर बंद केलं तर किती शुल्क?", "mr", "कर्जाचा नाही"]] as const) {
    expect(fromOtherPaper(SAMPLE_PAPER, question, lang)?.line!.text, question).toContain(words);
  }
});
test("closing the policy early, its second choice, is answered by code", async () => {
  for (const lang of ["en", "hi", "mr"] as const) {
    const { deps, chats } = setup();
    const choice = fromOtherPaper(SAMPLE_PAPER, "loan?", lang)!.choices![1];
    const asked = await askPage(deps, { text: SAMPLE_PAPER, question: choice, lang });
    expect(asked, `${choice} ${asked.line?.text}`).toMatchObject({ outcome: "answered" });
    expect(asked.line!.text).toContain("₹");
    expect(chats()).toBe(0);
  }
});
test("its own choices, policy questions and papers with a loan in them go on as before", () => {
  for (const lang of ["en", "hi", "mr"] as const) {
    for (const choice of fromOtherPaper(SAMPLE_PAPER, "loan?", lang)!.choices!) expect(fromOtherPaper(SAMPLE_PAPER, choice, lang), choice).toBeNull();
  }
  for (const question of ["How much do I pay every year?", "What if I pay late?", "What is the EMI?", "Can I prepay my premium?", "Can I take a loan against this policy?", "Is policy par loan mil sakta hai?", "इस पॉलिसी पर लोन मिलेगा?", "या पॉलिसीवर कर्ज मिळेल का?"]) {
    expect(fromOtherPaper(SAMPLE_PAPER, question, "en"), question).toBeNull();
  }
  expect(fromOtherPaper(`${SAMPLE_PAPER}\nLoans. A loan of up to 50% of the surrender value is allowed.`, HEARD[0]!, "en")).toBeNull();
  expect(fromOtherPaper(LOAN, HEARD[0]!, "en")).toBeNull();
});

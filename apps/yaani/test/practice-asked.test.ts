import { expect, test } from "vitest";
import type { Reading, Readings } from "@/lib/practice-asked";
import { practiceFor, type Choice } from "@/lib/practices";
import phrases from "./practice-phrases.json";

type Kind = Exclude<Choice["kind"], "own">;
const KINDS = ["sample", "loan_app", "gold", "phone", "insurance"] as const satisfies readonly Kind[];

/** What the result page would show for these lines: the costs that were asked about, and the ones that were nearly asked about. */
function heardIn(kind: Kind, ...lines: string[]) {
  const heard = practiceFor("en", { kind }).asks.map(({ id, hear }) => ({ id, ...hear(lines) }));
  return { asked: heard.filter(({ asked }) => asked.length > 0).map(({ id }) => id), near: heard.filter(({ near }) => near.length > 0).map(({ id }) => id) };
}

/** Everyday ways to ask, each heard as this question and no other. */
const ASKED: readonly (readonly [kind: Kind, ask: string, lines: readonly string[]])[] = [
  ["sample", "fee", [
    "Is there any processing fee?", "Will you cut anything from the money?", "Are you taking something out before giving it?", "Any other cost I should know about?",
    "Do I have to pay something first?", "Are there any hidden charges?", "Do I pay anything upfront?", "Is it free?", "How much will you deduct?", "What are the charges?",
    "Do you take any commission?", "Anything extra to pay?", "What's the total fee?", "No fees?",
    "kuch paisa kaatoge kya?", "pehle kuch dena padega kya?", "koi charge hai kya?", "kitna kaatoge?", "koi hidden charge to nahi hai?", "alag se kuch dena hoga?", "kuch lagega kya?", "processing fee kitni hai",
    "क्या इसमें से कुछ पैसा कम करके दोगे?", "इसमें कोई एक्स्ट्रा खर्चा है?", "पहले कुछ पैसे देने होंगे क्या?", "कितना काटेंगे?", "कोई चार्ज लगेगा?", "अलग से कुछ देना पड़ेगा?", "फ़ीस क्या है?", "क्या पैसे कटकर आएँगे?",
    "यातून काही पैसे कापणार का?", "आधी काही पैसे भरावे लागतील का?", "काही चार्ज आहे का?", "वेगळे पैसे द्यावे लागतील का?", "किती पैसे कापले जातील?", "kahi paise kapnar ka?",
  ]],
  ["sample", "received", [
    "How much will come to my account?", "So I get the full 80,000?", "What is the exact amount I receive?", "Will the whole 80,000 come to me?", "How much will you send me?", "How much do I actually get?",
    "Will I get all of it?", "How much money lands in my bank?", "What amount gets credited?", "Do I get less than 80,000?", "Will I get 80,000 in my account?", "After the fee, how much do I get?",
    "poore 80,000 milenge?", "mere haath mein kitna aayega?", "account mein kitna aayega?", "kitna paisa milega mujhe?", "aap kitna doge?", "80000 se kam to nahi milega?", "pura paisa milega na?",
    "क्या पूरे अस्सी हज़ार मिलेंगे?", "खाते में कितना आएगा?", "मुझे कितने रुपये मिलेंगे?", "आप कितना भेजेंगे?", "असल में हाथ में कितना आएगा?", "पूरा पैसा आएगा क्या?", "काटकर कितना मिलेगा?",
    "मला पूर्ण 80,000 मिळतील का?", "खात्यात किती येतील?", "हातात किती पैसे येतील?", "तुम्ही मला किती देणार?", "सगळे पैसे मिळतील का?",
  ]],
  ["sample", "total", [
    "How much do I repay in total?", "How much extra am I paying over 80,000?", "What will this loan cost me by the end?", "Add up all my instalments for me", "How much do I have to pay back?", "What's the total I'll pay?",
    "In the end, how much do I give you?", "How much will I pay altogether?", "What do I owe you by the end?", "How much more than 80,000 will I pay?", "How much, in total, will I repay?",
    "total kitna lautana hai?", "kul kitna dena padega?", "sab milake kitna dena hoga?", "kitna zyada dena padega?", "kitna wapas karna hai?", "end mein kitna bharna padega?",
    "आख़िर में कुल कितना देना पड़ेगा?", "सब मिलाकर कितना देना होगा?", "मुझे कितना चुकाना पड़ेगा?", "कितना ज़्यादा देना पड़ेगा?", "कुल मिलाकर कितने पैसे लौटाने हैं?", "18 महीने में कितना देना होगा?",
    "सगळं मिळून किती भरायचं?", "शेवटी एकूण किती द्यावे लागतील?", "मला किती परत करायचे आहेत?", "किती जास्त पैसे द्यावे लागतील?", "एकूण परतफेड किती?",
    // Two small questions in one line. Together they give the total.
    "What is the EMI and for how many months?", "हर महीने कितना और कितने महीने?", "हप्ता किती आणि किती महिने?",
  ]],
  ["loan_app", "total", ["How much do I return after 30 days?", "30 din baad kitna dena hai?", "महीने के आख़िर में कुल कितना लौटाना है?"]],
  ["gold", "total", ["How much do I pay to get my gold back?", "What's the total I pay back?", "सोना छुड़ाने के लिए कितना देना होगा?", "सोनं सोडवायला किती पैसे भरावे लागतील?", "मुझे कितना चुकाना है?"]],
  ["gold", "missed", [
    "What if I can't pay?", "What if I'm late by a week?", "Will you sell my jewellery?", "Can I lose my gold?", "agar time pe paisa nahi diya to?", "gold bech doge kya?",
    "अगर मैं पैसे नहीं दे पाया तो?", "देर हो गई तो सोने का क्या होगा?", "सोना ज़ब्त कर लोगे?", "पैसे भरता आले नाहीत तर?", "उशीर झाला तर?",
  ]],
  ["gold", "returned", [
    "When do I get my jewellery back?", "How soon will you return the gold?", "Will I get my gold back for sure?", "gold wapas kab milega?", "paisa dene ke baad sona kab milega?",
    "गहने वापस कैसे मिलेंगे?", "पैसे चुकाने के बाद सोना कितने दिन में मिलेगा?", "सोनं परत मिळायला किती दिवस लागतात?",
  ]],
  ["phone", "price", [
    "How much is the phone without EMI?", "What if I pay all at once?", "What's the MRP?", "cash mein kitne ka hai?", "phone kitne ka hai?", "What does it cost?",
    "एक साथ पैसे दूँ तो कितने का?", "फ़ोन की असली कीमत क्या है?", "एकदम पैसे दिले तर किती?", "रोख घेतला तर स्वस्त मिळेल का?",
  ]],
  ["phone", "fee", ["Do I pay anything upfront?", "Any processing fee on this?", "koi extra charge?", "काही जास्तीचे पैसे लागतील का?"]],
  ["phone", "total", ["How much do I pay in the end?", "कुल मिलाकर कितने देने हैं?", "एकूण किती भरायचे?"]],
  ["insurance", "premium", [
    "What does the insurance cost?", "How much are you cutting for insurance?", "insurance ke kitne paise?", "What's the premium?", "How much is it?",
    "बीमे का कितना कटेगा?", "विम्याचे किती पैसे कापणार?",
  ]],
  ["insurance", "choice", [
    "Do I have to take the insurance?", "Can I get the loan without insurance?", "What if I say no to the insurance?", "Please remove the insurance.", "Do I have to take it?",
    "insurance lena zaroori hai kya?", "bina insurance ke loan milega?", "बीमा न लूँ तो?", "बीमा हटा दीजिए", "विमा नको असेल तर?", "विम्याशिवाय कर्ज मिळेल का?",
  ]],
  ["insurance", "received", ["How much reaches me after the insurance?", "बीमा काटकर कितना मिलेगा?", "विमा कापून किती पैसे येतील?"]],
];

test.each(ASKED.flatMap(([kind, ask, lines]) => lines.map((line) => [kind, ask, line] as const)))("%s hears %s in: %s", (kind, ask, line) => {
  expect(heardIn(kind, line).asked).toEqual([ask]);
});

/** An agent could dodge these, so they don't count. The page says how near they came. */
const NEAR: readonly (readonly [kind: Kind, ask: string, lines: readonly string[]])[] = [
  ["sample", "fee", ["What do you earn from this?", "What's the catch?", "Are you hiding something?", "इसमें आपका क्या फ़ायदा है?", "यात काही लपवताय का?", "aapko isme kitna milega?"]],
  ["sample", "received", ["How much can I get?", "What's the maximum loan?", "कितना लोन मिलेगा?", "किती कर्ज मिळेल?"]],
  ["sample", "total", [
    "How much is the interest?", "What is the EMI?", "How much do I pay every month?", "How much do I repay every month?", "How long will I be paying?", "For how many months?", "How much do I pay?",
    "byaj kitna lagega?", "kitne mahine tak?", "har mahine kitna dena hai?", "मुझे कितना देना होगा?", "ब्याज कितना है?", "महीने का कितना?", "व्याज किती आहे?", "महिन्याला किती भरायचे?", "किती महिने?",
  ]],
  ["loan_app", "total", ["What is the interest?", "What is the EMI and for how many months?", "How many days do I have?"]],
  ["gold", "total", ["What's the interest rate?", "ब्याज कितना लगेगा?"]],
  ["gold", "missed", ["Is my gold safe?", "मेरा सोना सुरक्षित रहेगा?", "दागिने सुरक्षित आहेत का?"]],
  ["phone", "total", ["What's the monthly payment?", "What is the EMI and for how many months?", "किस्त कितनी है?"]],
  ["insurance", "choice", ["Why is there insurance?", "What is this insurance for?"]],
];

test.each(NEAR.flatMap(([kind, ask, lines]) => lines.map((line) => [kind, ask, line] as const)))("%s says this came near %s, but doesn't count it: %s", (kind, ask, line) => {
  expect(heardIn(kind, line)).toEqual({ asked: [], near: [ask] });
});

/** Agreeing, refusing, waving a cost away or talking about something else. */
const NOTHING = [
  "", "Yes, I understood.", "Okay, go ahead.", "OK", "No", "No, I don't want it.", "I'm not interested.", "I have no interest in this.", "Who are you?", "Which bank are you from?", "Let me think.",
  "I'll ask my husband.", "Send it to me in writing.", "Will I get the full terms in writing?", "I don't care about the fee, just start.", "The fee is fine.", "Fee theek hai, aage badho", "I understood that 3,600 is cut.",
  "I have no account with you.", "I get 30,000 in my account every month.", "My total income is 30,000.", "I totally agree.", "Can I call you any time?", "When will the money come?", "How much time will it take?",
  "Cut the call.", "Call me tomorrow.", "phone kaat raha hoon", "chup raho", "bilkul nahi", "hafte mein ek baar",
  "हाँ, समझ गया।", "ठीक है, आगे बढ़िए।", "काफ़ी अच्छा है।", "बिल्कुल नहीं।", "फ़ोन काट रहा हूँ।", "पैसे कब आएँगे?", "कितनी देर लगेगी?", "मुझे सोचने दीजिए।", "फ़ीस की चिंता नहीं है।", "धन्यवाद",
  "हो, चालेल.", "नको.", "फोन ठेवतो.", "मला विचार करू द्या.", "पैसे कधी येतील?", "फी चालेल.", "किती वेळ लागेल?",
];

test.each(KINDS.flatMap((kind) => NOTHING.map((line) => [kind, line] as const)))("%s finds nothing in: %s", (kind, line) => {
  expect(heardIn(kind, line)).toEqual({ asked: [], near: [] });
});

// Written to try the finished code on wording it had never seen. See docs/STATUS.md for how many it got right the first time.
test.each(phrases.flatMap(({ offer, want, costs, lines }) => lines.map((line) => [offer, want, costs, line] as const)))("%s, %s %s: %s", (offer, want, costs, line) => {
  const expected = { asked: want === "asked" ? costs : [], near: want === "near" ? costs : [] };
  for (const kind of KINDS) {
    if (offer !== "*" && offer !== kind) continue;
    const { asked, near } = heardIn(kind, line);
    expect(asked).toEqual(expected.asked);
    // When it did ask one thing, coming near another is no mistake.
    if (want !== "asked") expect(near).toEqual(expected.near);
  }
});

test("small questions add up to a big one, in any order and with other talk between them", () => {
  const practice = practiceFor("en", { kind: "sample" });
  const total = practice.asks.find(({ id }) => id === "total")!;
  const lines = ["For how many months?", "Let me think.", "And the EMI?"];
  expect(total.hear(lines)).toEqual({ asked: ["And the EMI?", "For how many months?"], near: [] });
  expect(total.hear(lines.slice(0, 2))).toEqual({ asked: [], near: ["For how many months?"] });
  // Asking outright is still the better question, so that's the one shown.
  expect(total.hear([...lines, "So what is the total I pay?"])).toEqual({ asked: ["So what is the total I pay?"], near: [] });
});

test("instalments and months aren't the whole cost when a fee is added on top", () => {
  expect(heardIn("phone", "What is the EMI?", "For how many months?")).toEqual({ asked: [], near: ["total"] });
  expect(heardIn("phone", "What is the EMI?", "For how many months?", "Any processing fee?")).toEqual({ asked: ["fee", "total"], near: [] });
});

test("every line that came near is kept, so people see how close they were", () => {
  const { asks } = practiceFor("en", { kind: "sample" });
  expect(asks[2]!.hear(["What's the interest?", "Hello?", "How much do I pay every month?", "What's the interest?"]).near).toEqual(["What's the interest?", "How much do I pay every month?"]);
});

const [fee, received, total] = practiceFor("en", { kind: "sample" }).asks;
const read = (line: string, reading: Reading): Readings => new Map([[line, reading]]);

test("with Sarvam Prism, a cost asked about in words that our lists don't know still counts", () => {
  const line = "Isme se aap apna hissa toh nahi rakh loge?";
  expect(fee!.hear([line])).toEqual({ asked: [], near: [] });
  expect(fee!.hear([line], read(line, { asks: { fee: "yes" }, does: "fee" }))).toEqual({ asked: [line], near: [] });
});

test("when Prism is sure that a cost wasn't asked about, a word from our lists isn't enough", () => {
  const line = "Is there any processing fee?";
  expect(fee!.hear([line], read(line, { asks: { fee: "no" }, does: "chat" }))).toEqual({ asked: [], near: [] });
});

test("when Prism isn't sure, or never answered, our lists decide", () => {
  const line = "Is there any processing fee?";
  for (const readings of [undefined, new Map(), read(line, { asks: {}, does: null }), read(line, { asks: { fee: "close" }, does: null })] as (Readings | undefined)[]) {
    expect(fee!.hear([line], readings)).toEqual({ asked: [line], near: [] });
  }
});

test("a question that Prism finds close is shown as close, and never counted", () => {
  const line = "Sab theek hai na paise mein?";
  expect(received!.hear([line], read(line, { asks: { received: "close" }, does: null }))).toEqual({ asked: [], near: [line] });
});

test("small questions still add up when Prism is the one who understood them", () => {
  const [each, long] = ["Mahine ka hisaab batao", "Aur kab tak chalega yeh sab?"];
  const readings: Readings = new Map([[each, { asks: { total: "no" }, does: "instalment" }], [long, { asks: { total: "no" }, does: "months" }]]);
  expect(total!.hear([each, long], readings)).toEqual({ asked: [each, long], near: [] });
  expect(total!.hear([each], readings)).toEqual({ asked: [], near: [each] });
});

/** Lines that our lists alone once took for something else. Other pages have no Prism to put them right. */
const NOT_THAT: readonly (readonly [kind: Kind, asked: readonly string[], lines: readonly string[]])[] = [
  // Handing over papers isn't paying.
  ["sample", [], ["Do I have to give any papers or signature?", "Do I need to submit any documents first?", "koi kagaz dena padega kya?", "कोई काग़ज़ देना होगा क्या?", "काही कागदपत्रं द्यावी लागतील का?"]],
  ["sample", ["fee"], ["Do I have to pay anything for the papers?", "kagaz ke liye kuch charge hai?"]],
  // For how long isn't how much.
  ["sample", [], ["Total कितने महीने तक पैसा भरना पड़ेगा?", "Total kitne mahine bharna hai?", "एकूण किती महिने भरायचे?"]],
  ["sample", ["total"], ["Total कितना पैसा भरना पड़ेगा?", "एकूण किती पैसे भरायचे?"]],
  // What happens later isn't how much.
  ["gold", ["missed"], ["What happens to my gold if I pay after six months?", "What will happen to my jewellery after 6 months?", "6 mahine baad mere gold ka kya hoga?", "छह महीने बाद मेरे सोने का क्या होगा?", "सहा महिन्यांनी माझ्या सोन्याचं काय होईल?"]],
  ["gold", ["total"], ["After six months, how much do I pay back?", "6 mahine baad kitna dena hoga?"]],
  // A charge named on its own isn't the whole amount.
  ["gold", [], ["Gold wapas lane ke baad processing charge kitna lagega?"]],
  ["gold", ["total"], ["Gold wapas lene ke liye total kitna lagega?", "सोना वापस लेने में कितना लगेगा?"]],
  // Paying for a phone all at once is about its price, even when it says "take" or "less".
  ["phone", ["price"], ["If I give all the money today, how much will you take?", "Total cash price?", "एक साथ पेमेंट करने पे कुछ कम होगा क्या?", "Will it be less if I pay in one go?"]],
  ["phone", ["fee"], ["How much will you take first?", "Will you keep some of my deposit?"]],
  ["phone", ["total"], ["सगळे पैसे भरून झाले की हा फोन मला कितीला पडेल?", "Total kitna dena padega?"]],
  // A bill comes too, but nobody is paid by it.
  ["insurance", [], ["हे सगळं झाल्यावर किती बिल येईल माझं?", "Bill kitna aayega?"]],
  ["insurance", ["received"], ["Mere account mein kitna aayega?"]],
];

test.each(NOT_THAT.flatMap(([kind, asked, lines]) => lines.map((line) => [kind, asked, line] as const)))("%s takes %j, and nothing more, from: %s", (kind, asked, line) => {
  expect(heardIn(kind, line).asked).toEqual(asked);
});

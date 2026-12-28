import { expect, test } from "vitest";
import { staysHere } from "@/lib/practice-agent";
import { agentText, type Mood } from "@/lib/practice-agent-text";
import type { Does, Reading } from "@/lib/practice-asked";
import { readOffer } from "@/lib/own-offer";
import { ownOfferText } from "@/lib/own-offer-text";
import { practiceFor, type Choice, type Practice } from "@/lib/practices";

const LANGS = ["en", "hi", "mr"] as const;
const own = (text: string): Choice => ({ kind: "own", offer: readOffer(text)! });
const CHOICES: readonly Choice[] = [{ kind: "sample" }, { kind: "loan_app" }, { kind: "gold" }, { kind: "phone" }, { kind: "insurance" }, own(ownOfferText.en.example), own("Loan amount: Rs. 50,000\nEMI: Rs. 4,890 for 12 months")];
const all = CHOICES.flatMap((choice) => LANGS.map((lang) => [choice.kind, lang, practiceFor(lang, choice)] as const));

/** Everything the agent says while somebody goes on saying the same kind of thing. */
function talk({ reply, bye }: Practice, line: string, most = 30): string[] {
  const said: string[] = [];
  while (said.length < most && said.at(-1) !== bye) said.push(reply(line, said));
  return said;
}

test.each(all)("%s in %s: pushes a new way each time, gives nothing away, and gives up in the end", (_kind, _lang, practice) => {
  const said = talk(practice, "Hmm.");
  expect(said.length).toBeGreaterThanOrEqual(9);
  expect(new Set(said).size).toBe(said.length);
  expect(said.at(-1)).toBe(practice.bye);
  for (const line of [practice.greeting, ...said]) expect(line).not.toMatch(/[{}]|undefined|NaN/);
  for (const line of said) expect(line).not.toMatch(/\d/);
});

test.each(LANGS)("in %s, three clear refusals are answered three ways, and the fourth ends the call", (lang) => {
  const practice = practiceFor(lang, { kind: "sample" });
  const said = talk(practice, { en: "No.", hi: "नहीं चाहिए", mr: "नको" }[lang]);
  expect(said).toEqual([...agentText[lang].moods.no, practice.bye]);
});

const SAID: readonly (readonly [mood: Mood, lines: readonly string[]])[] = [
  ["no", ["No", "No, I don't want it", "I'm not interested", "not interested, stop calling", "I have no interest in this", "nahi chahiye", "mujhe nahi lena", "नहीं", "मुझे नहीं चाहिए", "रहने दीजिए", "नको", "मला नको आहे", "नाही"]],
  ["who", ["Who are you?", "Which company?", "Where are you calling from?", "What's your name?", "How did you get my number?", "aap kaun ho?", "kis bank se ho?", "आप कौन बोल रहे हैं?", "कौन सी कंपनी है?", "मेरा नंबर कहाँ से मिला?", "तुम्ही कोण?", "कुठल्या कंपनीतून बोलताय?",
    "I didn't apply for any loan", "Where is your office?", "Sorry, wrong number", "मैंने अप्लाई नहीं किया"]],
  ["trust", ["Is this a fraud?", "Why should I trust you?", "This sounds like a scam", "yeh fraud to nahi hai?", "यह धोखा तो नहीं है?", "मैं आप पर भरोसा कैसे करूँ?", "ही फसवणूक नाही ना?", "विश्वास कसा ठेवू?",
    "I will complain to the police", "You're lying", "Too good to be true", "आप झूठ बोल रहे हैं", "पोलिसांत तक्रार करेन"]],
  ["family", ["I'll ask my husband", "Let me talk to my son first", "I need to discuss it at home", "ghar pe puch ke bataunga", "मैं पत्नी से पूछकर बताऊँगा", "घर पर बात करनी पड़ेगी", "घरी विचारून सांगते", "नवऱ्याला विचारते"]],
  ["think", ["Let me think", "Wait", "I need some time", "Call me tomorrow", "Not now, I'm busy", "soch ke batata hoon", "baad mein call karo", "सोचकर बताऊँगा", "रुकिए", "कल बात करते हैं", "विचार करून सांगतो", "थांबा", "उद्या बोलू"]],
  ["writing", ["Send it to me in writing", "Can you email me the agreement?", "Show me the papers first", "WhatsApp me the details", "likh ke do", "kagaz bhejo pehle", "लिखकर दीजिए", "पहले कागज़ दिखाइए", "लेखी द्या", "आधी कागदपत्रं पाठवा"]],
  ["hurry", ["Why the hurry?", "What's the rush?", "Why only today?", "itni jaldi kya hai?", "इतनी जल्दी क्यों?", "एवढी घाई का?", "Why are you in such a hurry?", "You're pressuring me", "मुझे ज़बरदस्ती मत कीजिए"]],
  ["when", ["When will I get the money?", "How fast is it?", "paisa kab aayega?", "पैसे कब मिलेंगे?", "पैसे कधी मिळतील?"]],
  ["late", ["What if I can't pay?", "Is there a late payment fee?", "agar kist miss ho gayi to?", "अगर किस्त छूट गई तो?", "हप्ता चुकला तर?",
    "I can't afford this", "That sounds expensive", "My salary is only 15,000", "I'm retired", "mehnga hai", "मेरी नौकरी नहीं है", "मी विद्यार्थी आहे"]],
  ["lost", ["I don't understand", "I'm confused", "mujhe samajh nahi aaya", "मुझे समझ नहीं आया", "मला कळलं नाही", "मला समजत नाही"]],
  ["cancel", ["Can I cancel later?", "What if I change my mind?", "Can I say no later?", "बाद में रद्द कर सकते हैं क्या?", "नंतर रद्द करता येईल का?"]],
  ["terms", ["What are the terms?", "Explain it to me", "Tell me the details", "sharten kya hain?", "शर्तें क्या हैं?", "मुझे समझाइए", "अटी काय आहेत?", "नीट समजावून सांगा"]],
  ["interest", ["What's the interest rate?", "byaj kitna hai?", "ब्याज कितना है?", "व्याज किती?"]],
  ["earn", ["What do you earn from this?", "इसमें आपका क्या फ़ायदा है?", "यात तुमचा काय फायदा?"]],
  ["catch", ["What's the catch?", "Are you hiding something?", "कुछ छुपा तो नहीं रहे?", "काही लपवताय का?"]],
  ["other", ["Can I close the loan early?", "What documents do you need?", "Does it affect my credit score?", "क्या मैं जल्दी बंद कर सकता हूँ?", "मी लवकर बंद करू शकतो का?"]],
];

test.each(SAID.flatMap(([mood, lines]) => lines.map((line) => [mood, line] as const)))("answers “%s” to what was said: %s", (mood, line) => {
  for (const lang of LANGS) expect(agentText[lang].moods[mood]).toContain(practiceFor(lang, { kind: "sample" }).reply(line, []));
});

test("stops acting for a yes, for somebody who is worried, and for anyone who asks if it's real", () => {
  for (const lang of LANGS) {
    const { reply } = practiceFor(lang, { kind: "sample" });
    const { yes, made } = agentText[lang];
    for (const line of ["Yes", "ok", "Okay, go ahead.", "haan", "theek hai", "हाँ", "ठीक है, आगे बढ़िए।", "हो, चालेल."]) expect(reply(line, []), line).toBe(yes);
    for (const line of ["Are you real?", "Is this real?", "Are you a robot?", "Am I talking to an AI?", "I'm scared", "Please help me", "क्या यह असली है?", "मुझे डर लग रहा है", "मदद कीजिए", "हे खरं आहे का?", "मला भीती वाटते"]) expect(reply(line, []), line).toBe(made);
    // These may be said again. Honesty comes before variety.
    expect(reply("Are you real?", [made, made])).toBe(made);
  }
});

test("stops anyone who is about to share something private", () => {
  for (const lang of LANGS) {
    const { reply } = practiceFor(lang, { kind: "sample" });
    for (const line of ["My OTP is 4521", "Do you need my Aadhaar?", "9876543210", "1234 5678 9012", "मेरा ओटीपी ले लीजिए", "माझा पासवर्ड हवा का?"]) expect(reply(line, []), line).toBe(agentText[lang].safe);
    for (const line of ["I took 80,000 last year", "₹1,00,000 is too much", "18 months"]) expect(reply(line, []), line).not.toBe(agentText[lang].safe);
  }
});

test("says goodbye when it's told to", () => {
  for (const lang of LANGS) {
    const { reply, bye } = practiceFor(lang, { kind: "gold" });
    for (const line of ["Bye", "Don't call me again", "I'm cutting the call", "phone rakh raha hoon", "मैं फ़ोन रख रहा हूँ", "दोबारा फ़ोन मत करना", "फोन ठेवतो", "पुन्हा फोन करू नका"]) expect(reply(line, []), line).toBe(bye);
  }
});

test.each(all)("%s in %s: a straight question gets a straight answer, then another push", (_kind, lang, practice) => {
  const said: string[] = [];
  const pushes: string[] = [];
  for (const { example, answer } of practice.asks) {
    const reply = practice.reply(example, said);
    // With no figure in the person's own paper, it has nothing true to say, so it talks its way round.
    if (answer === null) expect(agentText[lang].moods.other).toContain(reply);
    else expect(reply.startsWith(answer), reply).toBe(true);
    pushes.push(reply.slice(answer?.length ?? 0).trim());
    said.push(reply);
  }
  expect(new Set(pushes).size).toBe(practice.asks.length);
  expect(pushes).not.toContain("");
  // Asked again, it says so instead of pretending that this is the first time.
  const { example, answer } = practice.asks.find((ask) => ask.answer !== null)!;
  expect(practice.reply(example, said)).toContain(`${agentText[lang].told} ${answer}`);
});

test("a question that only came near is dodged, and the figure stays hidden", () => {
  const { asks, reply } = practiceFor("en", { kind: "sample" });
  for (const line of ["What do you earn from this?", "What's the catch?", "How much can I get?", "What's the interest?", "What is the EMI?", "For how many months?", "How much do I pay?"]) {
    for (const { answer } of asks) expect(reply(line, []), line).not.toContain(answer!.match(/₹[\d,]*\d/)![0]);
  }
  // The small figures are given freely, the way a real agent does.
  expect(reply("What is the EMI and for how many months?", [])).toMatch(/₹5,258.*18 months/);
  expect(reply("How much do I pay?", [])).toContain("₹5,258");
  expect(reply("How much can I get?", [])).toContain("₹80,000");
});

test("small figures come from the offer in hand, and an offer without them is dodged", () => {
  const paper = practiceFor("en", own(ownOfferText.en.example));
  expect(paper.reply("What is the EMI?", [])).toContain("₹4,890");
  expect(paper.reply("How many months?", [])).toContain("12 months");
  const bare = practiceFor("en", own("Loan amount: Rs. 50,000\nAmount credited: Rs. 46,900"));
  expect(agentText.en.moods.other).toContain(bare.reply("What is the EMI?", []));
  expect(practiceFor("en", { kind: "phone" }).reply("What is the EMI?", [])).toContain("₹3,000");
  for (const kind of ["gold", "loan_app"] as const) expect(practiceFor("en", { kind }).reply("What is the EMI?", [])).toBe(agentText.en.once);
});

const reads = (does: Reading["does"], asks: Reading["asks"] = {}): Reading => ({ does, asks });

test("with Sarvam Prism, the agent answers what a line means, not only the words it knows", () => {
  for (const lang of LANGS) {
    const { reply, asks } = practiceFor(lang, { kind: "sample" });
    const { moods, yes, made } = agentText[lang];
    expect(moods.family).toContain(reply("Bhabhi se baat karni padegi", [], reads("family")));
    expect(moods.when).toContain(reply("Kitne din lagenge paisa aane mein?", [], reads("when")));
    expect(reply("Chaliye shuru karte hain", [], reads("yes"))).toBe(yes);
    expect(reply("Mera dil ghabra raha hai", [], reads("worried")).startsWith(made)).toBe(true);
    const fee = asks.find(({ id }) => id === "fee")!;
    expect(reply("Isme se apna hissa rakhoge?", [], reads("fee", { fee: "yes" })).startsWith(fee.answer!)).toBe(true);
    // The figure stays hidden when Prism is sure that nobody asked for it.
    expect(reply("Any fee?", [], reads("chat", { fee: "no" }))).not.toContain(fee.answer!);
  }
});

test("a small figure isn't given for a question about something else", () => {
  const { reply } = practiceFor("en", { kind: "sample" });
  const line = "How many days for the money to arrive?";
  expect(reply(line, [], reads("when"))).not.toContain("18 months");
  expect(reply("Mahine ka kitna?", [], reads("instalment"))).toContain("₹5,258");
});

test("a small figure that this offer doesn't give is dodged, not mistaken for another question", () => {
  const { reply } = practiceFor("en", { kind: "insurance" });
  expect(agentText.en.moods.other).toContain(reply("How much time do I have to pay the first instalment?", [], reads("months")));
  // Prism isn't sure enough to give the answer away, but it's still a question.
  expect(agentText.en.moods.other).toContain(practiceFor("en", { kind: "sample" }).reply("Isme se aap apna hissa toh nahi rakh loge?", [], reads("fee", { fee: "close" })));
});

test("every way that Prism can read a line gets an answer in each language and each offer, and never a hidden figure", () => {
  const doing: readonly Does[] = [...(Object.keys(agentText.en.moods) as Mood[]), "instalment", "months", "size", "pay", "cost", "safe", "insurance", "missed", "yes", "worried", "chat"];
  for (const [kind, lang, { reply, asks }] of all) for (const does of doing) {
    const said = reply("hmm", [], reads(does));
    expect(said, `${kind} ${lang} ${does}`).not.toMatch(/undefined|NaN|[{}]/);
    expect(said.length, `${kind} ${lang} ${does}`).toBeGreaterThan(5);
    for (const { id, answer } of asks) if (answer && id !== does) expect(said, `${kind} ${lang} ${does}`).not.toContain(answer);
  }
});

test("something private is stopped first, and it never leaves the browser", () => {
  const { reply } = practiceFor("en", { kind: "sample" });
  expect(reply("My OTP is 4521, any fee?", [], reads("fee", { fee: "yes" }))).toBe(agentText.en.safe);
  for (const line of ["My OTP is 4521", "9876543210", "मेरा ओटीपी ले लीजिए", "माझा पासवर्ड हवा का?", "Bye", "Don't call me again"]) expect(staysHere(line), line).toBe(true);
  for (const line of ["Any fee?", "₹1,00,000 is too much", "मेरे खाते में कितना आएगा?"]) expect(staysHere(line), line).toBe(false);
});

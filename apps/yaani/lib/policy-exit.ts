// A scheduled payout and the right to leave a policy early can have different conditions.
// The person can either say a choice or tap it. Neither choice supplies a date or an amount.
import { askText } from "./ask-text";
import { surrenderCondition } from "./policy-plan";
import { line } from "./summary";
import type { Asked, SummaryLang } from "./summary-view";

const labels = {
  en: {
    title: "Which do you mean?",
    choices: ["First scheduled payout", "Closing the policy early"],
    rule: (n: number) => "This clause requires " + (n === 1 ? "1 year" : n + " years") + " of premiums for a surrender value. Ask the insurer for the exact date and amount.",
    missing: "I couldn't verify when you qualify for a surrender value. Ask the insurer for the surrender clause and a written quote.",
  },
  hi: {
    title: "आप क्या पूछना चाहते हैं?",
    choices: ["पहली बार पैसा मिलना", "पॉलिसी बीच में बंद करना"],
    rule: (n: number) => "इस शर्त के मुताबिक सरेंडर वैल्यू के लिए " + n + " साल का प्रीमियम भरना ज़रूरी है। सही तारीख़ और रकम बीमा कंपनी से पूछिए।",
    missing: "इन शर्तों से साफ़ नहीं है कि पॉलिसी बीच में बंद करने पर पैसा कब मिल सकता है। बीमा कंपनी से सरेंडर की शर्त और रकम लिखकर माँगिए।",
  },
  mr: {
    title: "तुम्हाला काय विचारायचं आहे?",
    choices: ["पहिल्यांदा पैसे मिळणे", "पॉलिसी मध्येच बंद करणे"],
    rule: (n: number) => "या अटीनुसार सरेंडर व्हॅल्यूसाठी " + n + " वर्षांचा प्रीमियम भरणं गरजेचं आहे. नेमकी तारीख आणि रक्कम विमा कंपनीला विचारा.",
    missing: "पॉलिसी मध्येच बंद केल्यास पैसे कधी मिळू शकतात हे या अटींवरून स्पष्ट होत नाही. विमा कंपनीकडून सरेंडरची अट आणि रक्कम लेखी मागा.",
  },
} as const;

const norm = (s: string) => s.normalize("NFC").trim().replace(/[?!.।]+$/u, "").toLowerCase();
// Partial withdrawals and the free look period have their own rules.
const OTHER = /\b(?:partial|free[ -]?look|cooling[ -]?off)\b|आंशिक|थोड़े पैसे|थोडे पैसे|फ्री लुक/iu;
const NEGATED = /\b(?:without|do not|don't|not|never)\b|बिना|न करता|नहीं|नाही/iu;
const EXIT = /\b(?:surrender(?:ing)?|leave early|exit early|cash out early|clos(?:e|ing) (?:my |the )?policy early)\b|सरेंडर|सरेन्डर/iu;
const BEFORE = /\b(?:early|before maturity|beech mei?n|samay se pehle)\b|बीच मे|समय से पहले|मुदतीपूर्वी|मध्येच/iu;
const WITHDRAW = /\b(?:cash out|withdraw(?:al)?|take (?:my |the )?money out|break(?! even)|tod(?:na|ne|u|un)?|band kar\w*)\b|तोड़|तोड|मोड|बंद कर|निकाल|काढ/iu;
const SCHEDULED = /\b(?:scheduled|first) (?:pay(?:ment|out)|benefit)\b|पहली बार|पहिल्यांदा/iu;
const CAN_LEAVE = /\b(?:can I|may I|how soon|eligible|allowed)\b|सकता|सकती|सकते|येईल|शकतो|शकते/iu;
const AMOUNT = /\b(?:how much|what amount|what if|what do I get back|kitn[aei])\b|कितन[ाेी]|किती/iu;

/** "Break my policy" can mean a premature exit or the end of the term. Ask before doing any date maths. */
export function exitIntent(question: string, lang: SummaryLang, when: boolean) {
  const q = norm(question);
  const [first, early] = labels[lang].choices;
  if (q === norm(first)) return "start";
  if (q === norm(early)) return "timing";
  if (OTHER.test(q)) return "paper";
  const withdrawal = WITHDRAW.test(q);
  const explicit = EXIT.test(q) || (withdrawal && BEFORE.test(q));
  if (!explicit && !withdrawal) return null;
  if (NEGATED.test(q)) return "paper";
  if (!explicit || SCHEDULED.test(q)) return "clarify";
  if (when) return "timing";
  if (AMOUNT.test(q)) return "leave";
  return withdrawal || CAN_LEAVE.test(q) ? "timing" : null;
}

export function clarifyPayout(question: string, lang: SummaryLang): Asked {
  const { title, choices } = labels[lang];
  return { question, line: line(lang, title, askText[lang].clarify), quotes: [], outcome: "clarify", choices };
}

export function surrenderTiming(text: string, question: string, lang: SummaryLang, paidYears: number): Asked {
  const t = labels[lang];
  const rule = surrenderCondition(text);
  if (rule && rule.least <= paidYears) return { question, line: line(lang, t.choices[1], t.rule(rule.least)), quotes: [rule.quote], outcome: "answered" };
  // An example for a particular year does not establish the earliest possible exit.
  const quotes = text.split("\n").map(s => s.trim()).filter(s => s.length <= 600 && /\b(?:policy surrendered|if you surrender|surrendering the policy)\b/i.test(s)).slice(0, 3);
  return { question, line: line(lang, t.choices[1], t.missing), quotes, outcome: quotes.length ? "line_only" : "not_found" };
}

// Somebody asks about a loan, but the paper is a policy. "I couldn't find this" would leave them thinking that the loan has no charges.
// Code decides this, and only for a policy that never mentions a loan. Otherwise the paper itself is read.
import { line } from "./summary";
import type { Asked, SummaryLang } from "./summary-view";

const POLICY = /\b(?:policyholder|sum assured|life assured|life insurance|insurance policy|premium paying term)\b/i;
const HAS_LOAN = /\b(?:loans?|EMIs?|borrowers?|lenders?)\b|लोन|कर्ज|क़र्ज़|ऋण/i;
const LOAN = /\b(?:loan|foreclos\w*)\b|लोन|कर्ज|क़र्ज़|ऋण/iu;
/** Many people call a premium an EMI, so "EMI" alone says nothing. A penalty on one is a question for a loan paper. */
const EMI = /\bEMIs?\b|ईएमआई/iu;
const LATE = /\b(?:late|penalt(?:y|ies)|fine|bounced?|miss(?:ed)?|der|jurmana)\b|देर|लेट|जुर्माना|पेनल्टी|पेनाल्टी|उशीर|दंड/iu;
/** Borrowing against the policy is a question about the policy. */
const ON_POLICY = /\bloan (?:on|against|from)\b|\b(?:get|take|give)(?: me)? (?:a |any )?loan\b|\b(?:par|pe) loan\b|(?:पर|पे) (?:लोन|कर्ज|क़र्ज़|ऋण)|पॉलिसीवर/iu;

const words: Readonly<Record<SummaryLang, { title: string; text: string; choices: readonly [string, string] }>> = {
  en: {
    title: "About this paper",
    text: "This paper is a policy, not a loan, so I can't tell you about a loan from it. Show me the loan paper to ask about that. Or do you want to know one of these about the policy?",
    choices: ["What if I pay the premium late?", "What do I get back if I close the policy early?"],
  },
  hi: {
    title: "इस काग़ज़ के बारे में",
    text: "ये काग़ज़ पॉलिसी का है, लोन का नहीं। इसलिए लोन के बारे में मैं इससे नहीं बता सकती। लोन के बारे में पूछना है, तो लोन का काग़ज़ दिखाइए। या फिर पॉलिसी के बारे में इनमें से कुछ जानना है?",
    choices: ["प्रीमियम देर से भरा तो क्या होगा?", "पॉलिसी बीच में बंद करने पर कितना वापस मिलेगा?"],
  },
  mr: {
    title: "या कागदाबद्दल",
    text: "हा कागद पॉलिसीचा आहे, कर्जाचा नाही. त्यामुळे कर्जाबद्दल मी यावरून सांगू शकत नाही. कर्जाबद्दल विचारायचं असेल, तर कर्जाचा कागद दाखवा. की पॉलिसीबद्दल यातलं काही जाणून घ्यायचं आहे?",
    choices: ["प्रीमियम उशिरा भरला तर काय होईल?", "पॉलिसी मध्येच बंद करायची असेल तर किती परत मिळेल?"],
  },
};

export function fromOtherPaper(paper: string, question: string, lang: SummaryLang): Asked | null {
  const isAboutLoan = LOAN.test(question) || (EMI.test(question) && LATE.test(question));
  if (!isAboutLoan || ON_POLICY.test(question) || !POLICY.test(paper) || HAS_LOAN.test(paper)) return null;
  const { title, text, choices } = words[lang];
  return { question, line: line(lang, title, text), quotes: [], outcome: "clarify", choices };
}

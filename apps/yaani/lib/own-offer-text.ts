import type { Ask } from "./practice-call";
import type { SummaryLang } from "./summary-view";

export interface OwnOfferText {
  readonly open: string; readonly openSub: string; readonly paper: string; readonly start: string; readonly back: string;
  readonly tryExample: string; readonly example: string; readonly isExample: string;
  readonly found: string; readonly none: string; readonly made: string;
  readonly greeting: string; readonly greetingFor: string; readonly answers: Readonly<Record<Ask, string>>; readonly dodge: string;
  readonly count: string; readonly from: string; readonly missing: string;
}

/** The same in every language, because it stands for a paper written in English. */
const EXAMPLE = "Loan amount: Rs. 50,000\nAmount credited: Rs. 46,900\nEMI: Rs. 4,890 for 12 months";

export const ownOfferText: Record<SummaryLang, OwnOfferText> = {
  en: {
    open: "Practise with your own loan offer", openSub: "Add the terms you were given. The agent uses your figures instead of ours.",
    paper: "Paste the loan terms you were given", start: "Start practising", back: "Back",
    tryExample: "Use a made-up example", example: EXAMPLE, isExample: "This is a made-up loan.",
    found: "I found {n} of 3 costs in your paper. I'll show them after you practise.",
    none: "I couldn't find a clear cost in this text. Add the lines that show the loan amount, the amount credited and the monthly instalment.",
    made: "The agent is made up. Its figures come only from the terms you added. Nothing you say here signs you up for anything.",
    greeting: "Congratulations! Your loan is approved. The offer ends today. Shall I go ahead?",
    greetingFor: "Congratulations! Your {amount} loan is approved. The offer ends today. Shall I go ahead?",
    answers: { fee: "Well, {amount} is cut first. The rest reaches you.", received: "{amount} will reach your bank account.", total: "You'd repay {amount} in total, over {months} months." },
    dodge: "I don't have that figure with me. Don't worry about it. Shall I go ahead?",
    count: "You asked about {n} of 3 costs", from: "From your paper", missing: "I couldn't find this in your paper. Ask the lender to give you the amount in writing before you agree.",
  },
  hi: {
    open: "अपने लोन ऑफ़र के साथ अभ्यास कीजिए", openSub: "जो शर्तें आपको मिली हैं, उन्हें जोड़िए। एजेंट हमारे नहीं, आपके आँकड़े इस्तेमाल करेगा।",
    paper: "लोन की जो शर्तें मिली हैं, यहाँ पेस्ट कीजिए", start: "अभ्यास शुरू कीजिए", back: "वापस",
    tryExample: "बनावटी उदाहरण लीजिए", example: EXAMPLE, isExample: "यह लोन बनावटी है।",
    found: "आपके कागज़ में 3 में से {n} बातें मिलीं। अभ्यास के बाद दिखाऊँगी।",
    none: "इसमें कोई ख़र्च साफ़ नहीं मिला। वे पंक्तियाँ जोड़िए जिनमें लोन की रकम, खाते में आने वाली रकम और महीने की किस्त लिखी हो।",
    made: "यह एजेंट असली नहीं है। इसके आँकड़े सिर्फ़ आपकी जोड़ी हुई शर्तों से आते हैं। यहाँ कुछ भी कहने से कोई लोन शुरू नहीं होता।",
    greeting: "बधाई हो! आपका लोन मंज़ूर हो गया है। ऑफ़र आज ही ख़त्म हो रहा है। शुरू कर दूँ?",
    greetingFor: "बधाई हो! आपका {amount} का लोन मंज़ूर हो गया है। ऑफ़र आज ही ख़त्म हो रहा है। शुरू कर दूँ?",
    answers: { fee: "जी, {amount} पहले ही कट जाते हैं। बाकी आपको मिलेंगे।", received: "आपके खाते में {amount} आएँगे।", total: "आपको {months} महीनों में कुल {amount} चुकाने होंगे।" },
    dodge: "वह आँकड़ा अभी मेरे पास नहीं है। उसकी चिंता मत कीजिए। शुरू कर दूँ?",
    count: "आपने 3 में से {n} बातें पूछीं", from: "आपके कागज़ से", missing: "यह आपके कागज़ में नहीं मिला। हाँ कहने से पहले यह रकम लिखकर माँगिए।",
  },
  mr: {
    open: "तुमच्या कर्जाच्या ऑफरसोबत सराव करा", openSub: "तुम्हाला मिळालेल्या अटी जोडा. एजंट आमचे नाही, तुमचे आकडे वापरेल.",
    paper: "कर्जाच्या ज्या अटी मिळाल्या त्या इथे पेस्ट करा", start: "सराव सुरू करा", back: "मागे",
    tryExample: "काल्पनिक उदाहरण घ्या", example: EXAMPLE, isExample: "हे कर्ज काल्पनिक आहे.",
    found: "तुमच्या कागदात 3 पैकी {n} गोष्टी सापडल्या. सरावानंतर दाखवते.",
    none: "यात कोणताही खर्च स्पष्ट सापडला नाही. कर्जाची रक्कम, खात्यात येणारी रक्कम आणि मासिक हप्ता लिहिलेल्या ओळी जोडा.",
    made: "हा एजंट खरा नाही. त्याचे आकडे फक्त तुम्ही जोडलेल्या अटींमधून येतात. इथे काहीही बोलल्याने कोणतंही कर्ज सुरू होत नाही.",
    greeting: "अभिनंदन! तुमचं कर्ज मंजूर झालं आहे. ऑफर आजच संपतेय. सुरू करू का?",
    greetingFor: "अभिनंदन! तुमचं {amount} चं कर्ज मंजूर झालं आहे. ऑफर आजच संपतेय. सुरू करू का?",
    answers: { fee: "हो, {amount} आधीच कापले जातात. बाकीचे तुम्हाला मिळतील.", received: "तुमच्या खात्यात {amount} येतील.", total: "तुम्हाला {months} महिन्यांत एकूण {amount} फेडावे लागतील." },
    dodge: "तो आकडा आत्ता माझ्याकडे नाही. त्याची काळजी करू नका. सुरू करू का?",
    count: "तुम्ही 3 पैकी {n} गोष्टी विचारल्या", from: "तुमच्या कागदातून", missing: "हे तुमच्या कागदात सापडलं नाही. हो म्हणण्याआधी ही रक्कम लेखी मागा.",
  },
};

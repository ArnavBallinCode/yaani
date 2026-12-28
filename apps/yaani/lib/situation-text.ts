import type { Hidden } from "./practice-asked";
import type { SituationId } from "./situations";
import type { SummaryLang } from "./summary-view";

type NamedAsk = Exclude<Hidden, "fee" | "received" | "total">;

export interface SituationText {
  readonly pick: string; readonly personal: string;
  readonly name: Readonly<Record<SituationId, string>>;
  readonly ask: Readonly<Record<NamedAsk, readonly [name: string, example: string]>>;
  readonly example: Readonly<Record<"fee" | "received" | "total", string>>;
  readonly made: string; readonly drafted: string;
  readonly rule: Partial<Readonly<Record<SituationId, string>>>; readonly source: string;
}

export const situationText: Record<SummaryLang, SituationText> = {
  en: {
    pick: "Which offer is it?", personal: "Personal loan",
    name: {
      loan_app: "Loan app", gold: "Gold loan",
      phone: "Phone on “no-cost” EMI", insurance: "Loan with insurance",
    },
    ask: {
      missed: ["If you miss a payment", "What happens if I miss a payment?"], returned: ["When your gold comes back", "When will I get my gold back?"],
      price: ["What it costs in cash", "What is the price if I pay cash?"], premium: ["What the insurance costs", "How much does the insurance cost?"],
      choice: ["Whether you can say no", "Is the insurance compulsory?"],
    },
    example: { fee: "Is any fee cut or added?", received: "How much will reach my bank account?", total: "How much will I repay in total?" },
    made: "The agent and {company} are made up. Nothing you say here signs you up for anything.", drafted: "Sarvam Cowork drafted many of the agent's lines. We wrote the rest, checked every line and set every figure.",
    rule: {
      loan_app: "RBI's rule: a digital loan must come with at least one day to back out. You return the money and pay only the cost for the time you had it, with no penalty. The lender may keep a processing fee if it told you about it first.",
      gold: "RBI's rule: the lender must return your gold within 7 working days of full repayment. If the delay is the lender's fault, it owes you ₹5,000 for each extra day.",
    },
    source: "Read the rule on RBI's site",
  },
  hi: {
    pick: "ऑफ़र किस चीज़ का है?", personal: "पर्सनल लोन",
    name: {
      loan_app: "लोन ऐप", gold: "गोल्ड लोन",
      phone: "“नो-कॉस्ट” किस्तों पर फ़ोन", insurance: "इंश्योरेंस वाला लोन",
    },
    ask: {
      missed: ["किस्त छूट जाए तो क्या होगा", "अगर किस्त छूट गई तो क्या होगा?"], returned: ["सोना कब वापस मिलेगा", "मेरा सोना कब वापस मिलेगा?"],
      price: ["नकद में कितने का है", "नकद में इसकी कीमत क्या है?"], premium: ["इंश्योरेंस कितने का है", "इंश्योरेंस का कितना पैसा लगेगा?"],
      choice: ["क्या आप मना कर सकते हैं", "क्या इंश्योरेंस लेना ज़रूरी है?"],
    },
    example: { fee: "क्या कोई फ़ीस कटेगी या जुड़ेगी?", received: "मेरे खाते में कितने पैसे आएँगे?", total: "मुझे कुल कितना चुकाना होगा?" },
    made: "यह एजेंट और {company} असली नहीं हैं। यहाँ कुछ भी कहने से कोई लोन शुरू नहीं होता।", drafted: "एजेंट की कई बातें Sarvam Cowork ने लिखीं। बाकी हमने लिखीं, हर पंक्ति जाँची और सारे आँकड़े ख़ुद तय किए।",
    rule: {
      loan_app: "RBI का नियम: डिजिटल लोन से पीछे हटने के लिए कम से कम एक दिन मिलना चाहिए। आप पैसे लौटाते हैं और सिर्फ़ उतने समय का ख़र्च देते हैं, कोई जुर्माना नहीं। प्रोसेसिंग फ़ीस पहले से बताई हो तो लोन देने वाला उसे रख सकता है।",
      gold: "RBI का नियम: पूरा पैसा चुकाने के 7 कामकाजी दिनों के अंदर आपका सोना लौटाना होता है। देरी लोन देने वाले की वजह से हो, तो उसे हर अतिरिक्त दिन के ₹5,000 आपको देने होते हैं।",
    },
    source: "RBI की साइट पर नियम पढ़िए",
  },
  mr: {
    pick: "ऑफर कशाची आहे?", personal: "पर्सनल लोन",
    name: {
      loan_app: "लोन अ‍ॅप", gold: "सोने तारण कर्ज",
      phone: "“नो-कॉस्ट” हप्त्यांवर फोन", insurance: "विम्यासह कर्ज",
    },
    ask: {
      missed: ["हप्ता चुकला तर काय होईल", "हप्ता चुकला तर काय होईल?"], returned: ["सोनं कधी परत मिळेल", "माझं सोनं कधी परत मिळेल?"],
      price: ["रोख किंमत किती", "रोख घेतल्यास किंमत किती?"], premium: ["विमा कितीचा आहे", "विम्याला किती पैसे लागतील?"],
      choice: ["तुम्ही नाही म्हणू शकता का", "विमा घेणं बंधनकारक आहे का?"],
    },
    example: { fee: "काही फी कापली किंवा जोडली जाईल का?", received: "माझ्या खात्यात किती पैसे येतील?", total: "मला एकूण किती पैसे फेडावे लागतील?" },
    made: "हा एजंट आणि {company} खरे नाहीत. इथे काहीही बोलल्याने कोणतंही कर्ज सुरू होत नाही.", drafted: "एजंटची बरीच वाक्यं Sarvam Cowork ने लिहिली. बाकीची आम्ही लिहिली, प्रत्येक ओळ तपासली आणि सगळे आकडे स्वतः ठरवले.",
    rule: {
      loan_app: "RBI चा नियम: डिजिटल कर्जातून माघार घ्यायला किमान एक दिवस मिळायला हवा. तुम्ही पैसे परत करता आणि फक्त तेवढ्या काळाचा खर्च देता, दंड नाही. प्रोसेसिंग फी आधी सांगितली असेल तर कर्ज देणारा ती ठेवू शकतो.",
      gold: "RBI चा नियम: पूर्ण पैसे फेडल्यावर 7 कामकाजाच्या दिवसांत तुमचं सोनं परत द्यावं लागतं. उशीर कर्ज देणाऱ्यामुळे झाला, तर प्रत्येक जादा दिवसाचे ₹5,000 तुम्हाला द्यावे लागतात.",
    },
    source: "RBI च्या साइटवर नियम वाचा",
  },
};

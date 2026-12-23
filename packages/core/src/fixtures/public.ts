// Safe for the browser. Never import the server fixtures here, and never add a figure that the terms do not state.
import type { PublicDoc, SampleId, Script } from "../types";

const draft = (en: string, hi: string, mr: string): Script => ({ text: { en, hi, mr }, reviewed: false });

const LOAN_TERMS = `1. Loan amount. The sanctioned loan amount is Rs. 80,000.
2. Processing fee. A processing fee of Rs. 3,600, which is not refundable, will be deducted from the sanctioned amount before payment. The borrower will receive Rs. 76,400 in their bank account.
3. Interest. Interest is charged at 22% per annum on a reducing balance basis.
4. Repayment. The loan is repayable in 18 equated monthly instalments of Rs. 5,258 each, a total of Rs. 94,644.
5. Late payment. Rs. 500 is payable for every instalment not received by its due date.
6. Early closure. A borrower who repays the loan in full before the end of the term must pay a charge of 4% of the outstanding principal.
7. Cooling-off. The borrower may cancel within 5 days of receiving the money by returning the principal with interest for the days used. No other charge applies.`;

const GYM_TERMS = `1. Fees. A joining fee of Rs. 1,000 is payable once at enrolment. The membership fee is Rs. 1,500 per month.
2. Minimum term. The membership runs for a minimum of 12 months.
3. Leaving early. A member who cancels before the minimum term ends must pay 50% of the membership fees for the remaining months.
4. Renewal. The membership renews for a further 12 months unless cancelled at least 30 days before it expires.`;

export const publicDocs: Readonly<Record<SampleId, PublicDoc>> = {
  "udaan-loan-v1": {
    id: "udaan-loan-v1",
    company: "Udaan Sample Finance",
    fictional: true,
    title: draft("Personal loan", "पर्सनल लोन", "पर्सनल लोन"),
    offer: draft("₹80,000 over 18 months", "80,000 रुपये, 18 महीने के लिए", "80,000 रुपये, 18 महिन्यांसाठी"),
    terms: LOAN_TERMS,
    steps: [
      { id: "guess", kind: "guess", label: draft("Your guess", "आपका अंदाज़ा", "तुमचा अंदाज") },
      { id: "reveal", kind: "reveal", label: draft("What reaches your bank", "खाते में कितना आएगा", "खात्यात किती येतील") },
      { id: "explain_total", kind: "explain", label: draft("Total to repay", "कुल कितना चुकाना है", "एकूण किती फेडायचे") },
      { id: "explain_late", kind: "explain", label: draft("Missed instalment", "किस्त चूकने पर", "हप्ता चुकल्यास") },
      { id: "explain_close", kind: "explain", label: draft("Closing early", "लोन जल्दी बंद करने पर", "कर्ज लवकर बंद केल्यास") },
      { id: "check1", kind: "check", label: draft("Question 1", "सवाल 1", "प्रश्न 1") },
      { id: "check2", kind: "check", label: draft("Question 2", "सवाल 2", "प्रश्न 2") },
    ],
  },
  "dumroo-gym-v1": {
    id: "dumroo-gym-v1",
    company: "Dumroo Sample Fitness",
    fictional: true,
    title: draft("Gym membership", "जिम मेंबरशिप", "जिम मेंबरशिप"),
    offer: draft("₹1,500 a month", "1,500 रुपये महीना", "महिन्याला 1,500 रुपये"),
    terms: GYM_TERMS,
    steps: [
      { id: "guess", kind: "guess", label: draft("Your guess", "आपका अंदाज़ा", "तुमचा अंदाज") },
      { id: "reveal", kind: "reveal", label: draft("What the first year costs", "पहले साल का खर्च", "पहिल्या वर्षाचा खर्च") },
      { id: "explain_term", kind: "explain", label: draft("Minimum term", "कम से कम कितने महीने", "कमीत कमी किती महिने") },
      { id: "explain_leave", kind: "explain", label: draft("Leaving early", "बीच में छोड़ने पर", "मध्येच सोडल्यास") },
      { id: "explain_renew", kind: "explain", label: draft("Renewal", "मेंबरशिप आगे बढ़ना", "मेंबरशिप पुढे चालू राहणे") },
      { id: "check1", kind: "check", label: draft("Question", "सवाल", "प्रश्न") },
    ],
  },
};

export const publicLabels = {
  fictional: draft("Sample company. Not real.", "ये कंपनी सिर्फ़ नमूना है, असली नहीं।", "ही कंपनी फक्त नमुना आहे, खरी नाही."),
  agree: draft("Agree", "मंज़ूर है", "मंजूर आहे"),
  think: draft("I need to think", "मुझे सोचना है", "मला विचार करायचा आहे"),
  talk_to_person: draft("Talk to a person", "किसी इंसान से बात करें", "एखाद्या व्यक्तीशी बोला"),
  type_instead: draft("Type instead", "लिखकर बताएँ", "टाइप करून सांगा"),
  audio_notice: draft(
    "Your voice is sent to Sarvam to turn it into text. We don't keep the recording.",
    "आपकी आवाज़ को लिखाई में बदलने के लिए Sarvam को भेजा जाता है। हम रिकॉर्डिंग नहीं रखते।",
    "तुमचा आवाज मजकुरात बदलण्यासाठी Sarvam कडे पाठवला जातो. आम्ही रेकॉर्डिंग ठेवत नाही.",
  ),
  mic_unavailable: draft("We can't use your microphone. Please type your answer.", "माइक नहीं चल रहा। अपना जवाब लिख दीजिए।", "माइक चालत नाही. तुमचं उत्तर टाइप करा."),
  voice_unavailable: draft(
    "Voice answers aren't working right now. Please type your answer.",
    "अभी बोलकर जवाब देना काम नहीं कर रहा। अपना जवाब लिख दीजिए।",
    "सध्या बोलून उत्तर देता येत नाही. तुमचं उत्तर टाइप करा.",
  ),
} as const satisfies Record<string, Script>;

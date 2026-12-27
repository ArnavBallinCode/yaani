import type { SummaryLang } from "./summary-view";

const labels = (en: string, hi: string, mr: string): Record<SummaryLang, string> => ({ en, hi, mr });

// Keep each explanation beside its literal source line. No personal details or arbitrary URL text.
const papers = {
  rent: {
    line: "Rs. 7,500 will be deducted from the deposit for painting when you leave.",
    explanation: labels("The landlord takes painting costs out of your deposit when you leave.",
      "घर छोड़ने पर पेंट का खर्च आपके डिपॉज़िट से कटेगा।", "घर सोडताना रंगकामाचा खर्च तुमच्या ठेवीतून कापला जाईल."),
    before: "Neem Sample Homes, rent agreement\nThe monthly rent is Rs. 15,000, due by the 5th of each month.\nThe security deposit is Rs. 45,000.",
    after: "There is a lock-in period of 11 months. Leaving earlier costs one month's rent.\nGive two months' notice in writing before you move out.\nMaintenance of Rs. 1,200 a month is charged separately.\nThe flat has two bedrooms and one balcony.",
  },
  subscription: {
    line: "Your free trial renews automatically at Rs. 499 a month after 7 days unless you cancel before the trial ends.",
    explanation: labels("Cancel before the trial ends to avoid the first monthly charge.",
      "पहली मासिक फ़ीस से बचने के लिए ट्रायल खत्म होने से पहले रद्द करें।", "पहिली मासिक फी टाळण्यासाठी ट्रायल संपण्याआधी सदस्यत्व रद्द करा."),
    before: "Koyal Sample Music, listening plan",
    after: "You can cancel in your account settings.\nA cancellation after billing takes effect at the end of the paid month.",
  },
  insurance: {
    line: "The policy excludes dental treatment unless it is needed because of an accident.",
    explanation: labels("Routine dental work is excluded. The exception is treatment needed because of an accident.",
      "दाँतों का सामान्य इलाज शामिल नहीं है। दुर्घटना की वजह से ज़रूरी इलाज इसका अपवाद है।", "दातांचा नेहमीचा उपचार यात नाही. अपघातामुळे लागणारा उपचार हा अपवाद आहे."),
    before: "Tara Sample Health, medical cover",
    after: "The annual premium is Rs. 8,000.\nKeep the original bills for any claim.",
  },
  card: {
    line: "If you pay only the minimum due, interest is charged on the unpaid balance.",
    explanation: labels("Paying the minimum still leaves you owing interest on the rest.",
      "सिर्फ़ न्यूनतम रकम भरने पर बाकी रकम पर ब्याज लगेगा।", "फक्त किमान रक्कम भरल्यास उरलेल्या रकमेवर व्याज लागेल."),
    before: "Kadamb Sample Card, monthly statement",
    after: "The payment due date is the 15th of the month.\nPayments received after the due date incur a late fee of Rs. 500.",
  },
} as const;

function sample<Id extends keyof typeof papers>(id: Id) {
  const { line, explanation, before, after } = papers[id];
  return { id, href: `/lens?sample=${id}`, line, explanation, text: [before, line, after].join("\n") };
}

// These are links to working checks. Only the four Lens examples load a document here.
export const agreements = [
  {
    id: "loan", href: "/demo",
    name: labels("Loan", "लोन", "कर्ज"),
    question: labels("How much reaches my bank?", "खाते में कितना आएगा?", "खात्यात किती येईल?"),
  },
  {
    ...sample("rent"),
    followUp: labels("How much notice must I give?", "कितने समय पहले सूचना देनी होगी?", "किती आधी सूचना द्यावी लागेल?"),
    name: labels("Rent", "किराया", "भाडे"),
    question: labels("What comes out of my deposit?", "डिपॉज़िट से क्या कटेगा?", "ठेवीतून काय कापतील?"),
  },
  {
    id: "gym", href: "/demo/gym",
    name: labels("Gym", "जिम", "जिम"),
    question: labels("What if I quit early?", "बीच में छोड़ने पर कितना लगेगा?", "लवकर सोडलं तर काय होईल?"),
  },
  {
    ...sample("subscription"),
    followUp: labels("How can I cancel?", "मैं इसे कैसे रद्द करूँ?", "सदस्यत्व कसं रद्द करू?"),
    name: labels("Subscription", "सब्सक्रिप्शन", "सदस्यत्व"),
    question: labels("When will I be charged?", "मुफ़्त ट्रायल के बाद पैसे कब कटेंगे?", "मोफत ट्रायलचे पैसे कधी लागतील?"),
  },
  {
    ...sample("insurance"),
    followUp: labels("What is the annual premium?", "साल का प्रीमियम कितना है?", "वार्षिक हप्ता किती आहे?"),
    name: labels("Insurance", "बीमा", "विमा"),
    question: labels("What isn’t covered?", "क्या कवर नहीं होगा?", "कशाचा खर्च मिळणार नाही?"),
  },
  {
    ...sample("card"),
    followUp: labels("When is my payment due?", "भुगतान कब तक करना है?", "पैसे कधीपर्यंत भरायचे आहेत?"),
    name: labels("Credit card", "क्रेडिट कार्ड", "क्रेडिट कार्ड"),
    question: labels("What if I pay just the minimum?", "सिर्फ़ न्यूनतम रकम भरूँ तो?", "फक्त किमान रक्कम भरली तर?"),
  },
] as const;

export type AgreementId = (typeof agreements)[number]["id"];

export const paperExamples = agreements.filter(a => "text" in a);

export function findPaper(id: string | null) {
  return paperExamples.find(example => example.id === id);
}

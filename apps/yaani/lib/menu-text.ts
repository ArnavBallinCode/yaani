// The names of Yaani's tools. The menu on every page and the list on the homepage both read these.
import { menuTextMore } from "./menu-text-more";
import type { ReadLang } from "./summary-view";

export const BEFORE = ["compare", "read", "offers", "practice", "lens"] as const;
export const AFTER = ["loan", "cancel", "savings"] as const;
export type ToolName = (typeof BEFORE)[number] | (typeof AFTER)[number];

export interface MenuText {
  readonly menu: string; readonly before: string; readonly after: string;
  readonly sites: string; readonly docs: string; readonly portal: string;
  /** Where `about` is missing, the ask box has already said what the page does. */
  readonly tools: Readonly<Record<ToolName, readonly [name: string, about?: string]>>;
}

export const menuText: Record<ReadLang, MenuText> = {
  en: {
    menu: "Menu", before: "Before you sign", after: "After you sign", sites: "For websites", docs: "Docs", portal: "Portal",
    tools: {
      compare: ["They promised. What does the paper say?", "Say what you were told and add a photo of the paper. See each promise beside its line."],
      read: ["Hear what could cost you", "Paste any terms. Get up to five points in English or any of 13 Indian languages."],
      offers: ["Which loan costs less?", "Put two offers side by side and see what you'd really repay."],
      practice: ["Practise with a pushy loan agent", "Five offers to practise on. Three things stay hidden until you ask."],
      lens: ["Ask the paper a question", "Rent, insurance, gym or card terms. Every answer shows its line."],
      loan: ["What is my loan really costing?", "In our example they said 12%, and it costs 30.5%. Yaani writes the letter asking about fees you weren't told of."],
      cancel: ["Can I still cancel?", "See the days left, and put the last safe day in your calendar."],
      savings: ["Keep track of my money", "Charges, refunds and deadlines, kept only in your browser."],
    },
  },
  hi: {
    menu: "मेन्यू", before: "साइन करने से पहले", after: "साइन करने के बाद", sites: "वेबसाइट के लिए", docs: "Docs (अंग्रेज़ी)", portal: "पोर्टल",
    tools: {
      compare: ["उन्होंने वादा किया। कागज़ क्या कहता है?", "बताइए कि आपसे क्या कहा गया और कागज़ की फ़ोटो जोड़िए। हर वादे के साथ उसकी पंक्ति देखिए।"],
      read: ["सुनिए, किन बातों से पैसे कट सकते हैं", "कोई भी शर्तें पेस्ट कीजिए। अंग्रेज़ी या 13 भारतीय भाषाओं में ज़्यादा से ज़्यादा पाँच बातें पाइए।"],
      offers: ["कौन-सा लोन सस्ता है?", "दो ऑफ़र साथ रखिए और देखिए कि असल में कितना चुकाना होगा।"],
      practice: ["ज़ोर देने वाले लोन एजेंट के साथ अभ्यास", "तीन बातें वह तभी बताता है जब आप पूछें। देखिए, आप कितनी निकलवा पाते हैं।"],
      lens: ["कागज़ से सवाल पूछिए", "किराया, बीमा, जिम या कार्ड की शर्तें। हर जवाब के साथ उसकी पंक्ति दिखती है।"],
      loan: ["मेरा लोन असल में कितने का पड़ रहा है?", "हमारे उदाहरण में 12% बताया गया, पर असल में 30.5% पड़ता है। जो फ़ीस नहीं बताई गई, उसे पूछने की चिट्ठी Yaani लिखती है।"],
      cancel: ["क्या यह अब भी रद्द हो सकता है?", "देखिए कितने दिन बचे हैं, और आख़िरी सुरक्षित तारीख़ कैलेंडर में डालिए।"],
      savings: ["मेरे पैसों का हिसाब", "शुल्क, रिफ़ंड और आख़िरी तारीख़ें, सिर्फ़ आपके ब्राउज़र में।"],
    },
  },
  mr: {
    menu: "मेनू", before: "सही करण्याआधी", after: "सही केल्यानंतर", sites: "वेबसाइटसाठी", docs: "Docs (इंग्रजी)", portal: "पोर्टल",
    tools: {
      compare: ["त्यांनी वचन दिलं. कागद काय सांगतो?", "तुम्हाला काय सांगितलं ते बोला आणि कागदाचा फोटो जोडा. प्रत्येक वचनाशेजारी त्याची ओळ पाहा."],
      read: ["कशामुळे पैसे जाऊ शकतात ते ऐका", "कोणत्याही अटी पेस्ट करा. इंग्रजी किंवा 13 भारतीय भाषांत जास्तीत जास्त पाच मुद्दे मिळवा."],
      offers: ["कोणतं कर्ज स्वस्त आहे?", "दोन ऑफर शेजारी ठेवा आणि खरंच किती फेडावं लागेल ते पाहा."],
      practice: ["घाई करणाऱ्या कर्ज एजंटसोबत सराव", "तीन गोष्टी तो तुम्ही विचारल्यावरच सांगतो. तुम्हाला किती सापडतात ते पाहा."],
      lens: ["कागदाला प्रश्न विचारा", "भाडं, विमा, जिम किंवा कार्डच्या अटी. प्रत्येक उत्तरासोबत त्याची ओळ दिसते."],
      loan: ["माझं कर्ज खरंच कितीला पडतंय?", "आमच्या उदाहरणात 12% सांगितलं, पण खरं तर 30.5% पडतं. न सांगितलेल्या फीबद्दल विचारणारं पत्र Yaani लिहिते."],
      cancel: ["हे अजून रद्द करता येईल का?", "किती दिवस उरले ते पाहा, आणि शेवटची सुरक्षित तारीख कॅलेंडरमध्ये टाका."],
      savings: ["माझ्या पैशांची नोंद", "शुल्क, परतावा आणि शेवटच्या तारखा, फक्त तुमच्या ब्राउझरमध्ये."],
    },
  },
  ...menuTextMore,
};

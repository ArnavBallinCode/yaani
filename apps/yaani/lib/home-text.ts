import type { SummaryLang } from "./summary-view";

type Tool = readonly [name: string, about: string];

export interface HomeText {
  readonly language: string;
  readonly nav: Readonly<Record<"try" | "tools" | "sites" | "docs" | "portal", string>>;
  readonly title: string; readonly lead: string; readonly voice: string; readonly watch: string;
  readonly opening: {
    readonly ask: (borrowed: string) => string; readonly same: string; readonly yes: string; readonly right: string;
    readonly wrong: (borrowed: string) => string; readonly cut: (fee: string) => string; readonly that: string; readonly reaches: string; readonly again: string;
    readonly agree: string; readonly agreed: string; readonly signed: string; readonly open: string; readonly pressed: string; readonly locked: string; readonly clause: string;
  };
  readonly yesTitle: string; readonly yesSub: string; readonly answers: readonly (readonly [said: string, then: string])[]; readonly widget: string;
  readonly filmTitle: string; readonly filmSub: string; readonly transcript: string; readonly film: readonly string[];
  readonly toolsTitle: string; readonly before: string; readonly after: string;
  readonly tools: Readonly<Record<"compare" | "read" | "offers" | "practice" | "lens" | "loan" | "cancel" | "savings", Tool>>;
  readonly addTitle: string; readonly lock: string; readonly lockSub: string; readonly guide: string; readonly openPortal: string;
  readonly explain: string; readonly explainSub: string; readonly sample: string;
  readonly extension: string; readonly download: string; readonly steps: readonly string[];
  readonly demos: Readonly<Record<"loan" | "gym" | "agreement", string>>;
  readonly foot: readonly [string, string]; readonly privacy: string;
}

export const homeText: Record<SummaryLang, HomeText> = {
  en: {
    language: "Language",
    nav: { try: "Try it", tools: "Tools", sites: "For websites", docs: "Docs", portal: "Portal" },
    title: "The Agree button that opens only when you understand.",
    lead: "Yaani explains the terms that cost you money, aloud, in Hindi, Marathi or English. Then it asks a real question, and you answer in your own words.",
    voice: "Try it with your voice", watch: "Watch the film (1:22)",
    opening: {
      ask: (borrowed) => `You borrow ${borrowed}. How much reaches your bank?`, same: "Same fee.", yes: "Yes, I understood", right: "That's right.",
      wrong: (borrowed) => `${borrowed} is what you borrow.`, cut: (fee) => `The ${fee} fee is cut before the money is sent.`, that: "यानी", reaches: ", what reaches your bank is", again: "Ask me with a different loan",
      agree: "I agree", agreed: "Agreed", signed: "This is a sample, so nothing was signed.", open: "It's open. You know what you're agreeing to.",
      pressed: "Everyone says yes. Tell me the amount, and it opens.", locked: "Locked until you know what reaches your bank.", clause: "Part of a sample loan agreement",
    },
    yesTitle: "“Yes, I understood” doesn't count.",
    yesSub: "Everyone says yes to a yes-or-no question. So Yaani gives you a real situation and listens to your answer.",
    answers: [
      ["Yes, I understood.", "Asks again, kindly, for your own words."],
      ["₹3,600 will be short.", "That's right, and Yaani moves on."],
      ["Yes, it covers the fee.", "Explains that one point another way, then asks with different numbers, so repeating the answer doesn't work."],
      ["What's the interest rate?", "Shows the exact line of the terms. It never makes one up."],
    ],
    widget: "Try Yaani on a sample loan",
    filmTitle: "Where did ₹3,600 go?", filmSub: "Follow a fictional ₹80,000 loan from the fine print to the amount that reaches your bank.",
    transcript: "Read the film transcript",
    film: [
      "Music plays. A fictional lender approves ₹80,000. Yaani highlights the agreement line that deducts a ₹3,600 processing fee before payment. The borrower receives ₹76,400.",
      "Each missed instalment costs ₹500. Yaani asks how much two missed payments would cost. “Yes, I understood” prompts another try. The borrower types ₹1,000 and can agree, take time to think or talk to a person.",
      "On a phone, the borrower checks the figures. The quoted annual rate is 22%. Including the fee, the annual rate is about 28.3%. Repaying ₹94,644 after receiving ₹76,400 costs ₹18,244. The results appear in English, Hindi and Marathi.",
      "Hear it. Before you sign. Yaani. Know before you agree.",
    ],
    toolsTitle: "More help, whenever you need it.", before: "Before you sign", after: "After you sign",
    tools: {
      compare: ["They promised. What does the paper say?", "Say what you were told and add a photo of the paper. See each promise beside its line."],
      read: ["Hear what could cost you", "Paste any terms. Get up to five points in English or any of 13 Indian languages."],
      offers: ["Which loan costs less?", "Put two offers side by side and see what you'd really repay."],
      practice: ["Practise with a pushy loan agent", "Three costs stay hidden until you ask. See which ones you find."],
      lens: ["Ask the paper a question", "Rent, insurance, gym or card terms. Every answer shows its line."],
      loan: ["What is my loan really costing?", "In our example they said 12%, and it costs 30.5%. Yaani writes the letter asking about fees you weren't told of."],
      cancel: ["Can I still cancel?", "See the days left, and put the last safe day in your calendar."],
      savings: ["Keep track of my money", "Charges, refunds and deadlines, kept only in your browser."],
    },
    addTitle: "Put it on your own page.",
    lock: "Lock the Agree button", lockSub: "Add your terms, approve the questions Yaani writes, and get a site key. After a pass, your server checks a one-time token.", guide: "See the setup guide", openPortal: "Open the portal",
    explain: "Or just explain the page", explainSub: "One line, no sign-up. Visitors get an “Explain this page” button.", sample: "Try it on sample terms",
    extension: "Use it on any site, with the Chrome extension", download: "Download the extension",
    steps: ["Unzip it.", "Open chrome://extensions and turn on Developer mode.", "Choose “Load unpacked” and pick the unzipped folder.", "Open any page with terms and press the Yaani button."],
    demos: { loan: "A ₹80,000 loan with a fee that's cut first", gym: "A gym plan that costs money to leave", agreement: "The same loan inside a longer contract to read and sign" },
    foot: [
      "Udaan, Dumroo and the loan figures above are made up for this demo. Voice, speech and judgement by Sarvam. In a check, code works out every number, never a model. In a summary, code drops any point with a number that isn't in its marked line.",
      "Yaani shows evidence that someone understood. It isn't legal proof, and it never tells you whether to sign.",
    ],
    privacy: "What Yaani reads and keeps",
  },
  hi: {
    language: "भाषा",
    nav: { try: "आज़माइए", tools: "मदद", sites: "वेबसाइट के लिए", docs: "Docs", portal: "पोर्टल" },
    title: "समझने पर ही खुलने वाला “मंज़ूर है” बटन।",
    lead: "जिन शर्तों से आपके पैसे कटते हैं, Yaani उन्हें हिंदी, मराठी या अंग्रेज़ी में बोलकर समझाती है। फिर एक असली सवाल पूछती है, और आप अपने शब्दों में जवाब देते हैं।",
    voice: "बोलकर आज़माइए", watch: "फ़िल्म देखिए (1:22)",
    opening: {
      ask: (borrowed) => `आपने ${borrowed} का लोन लिया। आपके खाते में कितने पैसे आएँगे?`, same: "फ़ीस वही है।", yes: "हाँ, समझ आ गया", right: "सही जवाब।",
      wrong: (borrowed) => `${borrowed} तो लोन की रकम है।`, cut: (fee) => `पैसे भेजने से पहले ${fee} की फ़ीस कट जाती है।`, that: "यानी", reaches: ", आपके खाते में आएँगे", again: "दूसरे लोन के साथ पूछिए",
      agree: "मंज़ूर है", agreed: "मंज़ूर हो गया", signed: "यह सिर्फ़ नमूना है, इसलिए कुछ साइन नहीं हुआ।", open: "बटन खुल गया। अब आप जानते हैं कि किस बात पर हाँ कह रहे हैं।",
      pressed: "हाँ तो सब कह देते हैं। रकम बताइए, तब यह खुलेगा।", locked: "जब तक आप नहीं जानते कि खाते में कितना आएगा, यह बंद रहेगा।", clause: "लोन के एक नमूना समझौते का हिस्सा",
    },
    yesTitle: "“हाँ, समझ आ गया” काफ़ी नहीं है।",
    yesSub: "हाँ या ना वाले सवाल पर सब हाँ कह देते हैं। इसलिए Yaani एक असली स्थिति बताकर आपका जवाब सुनती है।",
    answers: [
      ["हाँ, समझ आ गया।", "Yaani प्यार से फिर पूछती है, ताकि आप अपने शब्दों में बताएँ।"],
      ["₹3,600 कम पड़ेंगे।", "सही जवाब, और Yaani आगे बढ़ती है।"],
      ["हाँ, उतने में फ़ीस भर जाएगी।", "वही बात दूसरे तरीके से समझाती है, फिर अलग रकम के साथ पूछती है। इसलिए रटा हुआ जवाब नहीं चलता।"],
      ["ब्याज की दर कितनी है?", "शर्तों की वही पंक्ति दिखाती है। अपने मन से कुछ नहीं बनाती।"],
    ],
    widget: "नमूना लोन पर Yaani आज़माइए",
    filmTitle: "₹3,600 कहाँ गए?", filmSub: "एक बनावटी ₹80,000 के लोन में देखिए कि बारीक अक्षरों से लेकर आपके खाते तक क्या होता है। फ़िल्म अंग्रेज़ी में है।",
    transcript: "फ़िल्म में क्या है, पढ़िए",
    film: [
      "संगीत बजता है। एक बनावटी कंपनी ₹80,000 का लोन मंज़ूर करती है। Yaani समझौते की वह पंक्ति दिखाती है जिससे पहले ही ₹3,600 की प्रोसेसिंग फ़ीस कट जाती है। लोन लेने वाले को ₹76,400 मिलते हैं।",
      "हर छूटी किस्त पर ₹500 लगते हैं। Yaani पूछती है कि दो किस्तें छूटने पर कितना लगेगा। “हाँ, समझ आ गया” कहने पर वह फिर पूछती है। लोन लेने वाला ₹1,000 लिखता है। अब वह हाँ कह सकता है, सोचने का समय ले सकता है या किसी से बात कर सकता है।",
      "फ़ोन पर वह सारे आँकड़े देखता है। बताई गई सालाना दर 22% है। फ़ीस जोड़ने पर यह क़रीब 28.3% होती है। ₹76,400 पाकर ₹94,644 चुकाने का ख़र्च ₹18,244 है। नतीजे अंग्रेज़ी, हिंदी और मराठी में दिखते हैं।",
      "सुनिए। साइन करने से पहले। Yaani. हाँ कहने से पहले जानिए।",
    ],
    toolsTitle: "जब ज़रूरत हो, और मदद।", before: "साइन करने से पहले", after: "साइन करने के बाद",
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
    addTitle: "इसे अपनी वेबसाइट पर लगाइए।",
    lock: "“मंज़ूर है” बटन को लॉक कीजिए", lockSub: "अपनी शर्तें जोड़िए, Yaani के लिखे सवाल मंज़ूर कीजिए और साइट की (site key) पाइए। ग्राहक के समझ लेने पर आपका सर्वर एक बार चलने वाला टोकन जाँचता है।", guide: "लगाने का तरीका देखिए (अंग्रेज़ी में)", openPortal: "पोर्टल खोलिए",
    explain: "या सिर्फ़ पेज को समझाइए", explainSub: "बस एक लाइन, कोई साइन-अप नहीं। आने वालों को “यह पेज समझाइए” का बटन मिलता है।", sample: "नमूना शर्तों पर आज़माइए",
    extension: "Chrome एक्सटेंशन से किसी भी साइट पर चलाइए", download: "एक्सटेंशन डाउनलोड कीजिए",
    steps: ["उसे अनज़िप कीजिए।", "chrome://extensions खोलिए और Developer mode चालू कीजिए।", "“Load unpacked” दबाइए और अनज़िप किया फ़ोल्डर चुनिए।", "शर्तों वाला कोई भी पेज खोलिए और Yaani का बटन दबाइए।"],
    demos: { loan: "₹80,000 का लोन, जिसमें फ़ीस पहले ही कट जाती है", gym: "जिम का प्लान, जिसे छोड़ने पर पैसे लगते हैं", agreement: "वही लोन, एक लंबे समझौते के अंदर" },
    foot: [
      "Udaan, Dumroo और ऊपर दिए लोन के आँकड़े इस डेमो के लिए बनाए गए हैं। आवाज़, बोली और परख Sarvam की है। जाँच में हर हिसाब कोड करता है, AI मॉडल नहीं। सारांश में ऐसी कोई बात नहीं रखी जाती जिसकी संख्या उसकी पंक्ति में न हो।",
      "Yaani दिखाती है कि किसी ने बात समझी। यह कानूनी सबूत नहीं है, और Yaani कभी नहीं कहती कि साइन करें या नहीं।",
    ],
    privacy: "Yaani क्या पढ़ती और रखती है (अंग्रेज़ी में)",
  },
  mr: {
    language: "भाषा",
    nav: { try: "वापरून पाहा", tools: "मदत", sites: "वेबसाइटसाठी", docs: "Docs", portal: "पोर्टल" },
    title: "समजल्यावरच उघडणारं “मान्य आहे” बटण.",
    lead: "ज्या अटींमुळे तुमचे पैसे जातात, त्या Yaani हिंदी, मराठी किंवा इंग्रजीत बोलून समजावते. मग एक खरा प्रश्न विचारते, आणि तुम्ही तुमच्या शब्दांत उत्तर देता.",
    voice: "बोलून वापरून पाहा", watch: "फिल्म पाहा (1:22)",
    opening: {
      ask: (borrowed) => `तुम्ही ${borrowed} चं कर्ज घेतलं. तुमच्या खात्यात किती पैसे येतील?`, same: "फी तीच आहे.", yes: "हो, समजलं", right: "बरोबर.",
      wrong: (borrowed) => `${borrowed} ही तर कर्जाची रक्कम आहे.`, cut: (fee) => `पैसे पाठवण्याआधी ${fee} फी कापली जाते.`, that: "म्हणजे", reaches: ", तुमच्या खात्यात येतील", again: "दुसऱ्या कर्जासह विचारा",
      agree: "मान्य आहे", agreed: "मान्य केलं", signed: "हा फक्त नमुना आहे, त्यामुळे कशावरही सही झालेली नाही.", open: "बटण उघडलं. तुम्ही कशाला हो म्हणताय ते आता तुम्हाला माहीत आहे.",
      pressed: "हो तर सगळेच म्हणतात. रक्कम सांगा, मग हे उघडेल.", locked: "खात्यात किती येईल हे कळेपर्यंत हे बंद राहील.", clause: "कर्जाच्या नमुना कराराचा भाग",
    },
    yesTitle: "“हो, समजलं” पुरेसं नाही.",
    yesSub: "हो किंवा नाही अशा प्रश्नाला सगळे हो म्हणतात. म्हणून Yaani एक खरी परिस्थिती सांगून तुमचं उत्तर ऐकते.",
    answers: [
      ["हो, समजलं.", "Yaani प्रेमाने पुन्हा विचारते, म्हणजे तुम्ही तुमच्या शब्दांत सांगाल."],
      ["₹3,600 कमी पडतील.", "बरोबर, आणि Yaani पुढे जाते."],
      ["हो, तेवढ्यात फी भागेल.", "तीच गोष्ट वेगळ्या पद्धतीने समजावते आणि वेगळ्या रकमेसह विचारते. त्यामुळे पाठ केलेलं उत्तर चालत नाही."],
      ["व्याजदर किती आहे?", "अटींमधली नेमकी ओळ दाखवते. स्वतःहून काहीही बनवत नाही."],
    ],
    widget: "नमुना कर्जावर Yaani वापरून पाहा",
    filmTitle: "₹3,600 कुठे गेले?", filmSub: "एका काल्पनिक ₹80,000 च्या कर्जात बारीक अक्षरांपासून तुमच्या खात्यापर्यंत काय होतं ते पाहा. फिल्म इंग्रजीत आहे.",
    transcript: "फिल्ममध्ये काय आहे ते वाचा",
    film: [
      "संगीत वाजतं. एक काल्पनिक कंपनी ₹80,000 चं कर्ज मंजूर करते. Yaani करारातली ती ओळ दाखवते, जिच्यामुळे आधीच ₹3,600 प्रोसेसिंग फी कापली जाते. कर्ज घेणाऱ्याला ₹76,400 मिळतात.",
      "प्रत्येक चुकलेल्या हप्त्यावर ₹500 लागतात. दोन हप्ते चुकले तर किती लागतील, असं Yaani विचारते. “हो, समजलं” म्हटल्यावर ती पुन्हा विचारते. कर्ज घेणारा ₹1,000 लिहितो. आता तो हो म्हणू शकतो, विचार करायला वेळ घेऊ शकतो किंवा कोणाशी बोलू शकतो.",
      "फोनवर तो सगळे आकडे पाहतो. सांगितलेला वार्षिक दर 22% आहे. फी धरली तर तो सुमारे 28.3% होतो. ₹76,400 मिळून ₹94,644 फेडण्याचा खर्च ₹18,244 आहे. निकाल इंग्रजी, हिंदी आणि मराठीत दिसतात.",
      "ऐका. सही करण्याआधी. Yaani. हो म्हणण्याआधी जाणून घ्या.",
    ],
    toolsTitle: "गरज असेल तेव्हा आणखी मदत.", before: "सही करण्याआधी", after: "सही केल्यानंतर",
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
    addTitle: "तुमच्या वेबसाइटवर लावा.",
    lock: "“मान्य आहे” बटण लॉक करा", lockSub: "तुमच्या अटी जोडा, Yaani ने लिहिलेले प्रश्न मंजूर करा आणि साइट की (site key) मिळवा. ग्राहकाला समजल्यावर तुमचा सर्व्हर एकदाच चालणारं टोकन तपासतो.", guide: "लावण्याची पद्धत पाहा (इंग्रजीत)", openPortal: "पोर्टल उघडा",
    explain: "किंवा फक्त पेज समजावा", explainSub: "फक्त एक ओळ, साइन-अप नाही. येणाऱ्यांना “हे पेज समजावा” असं बटण मिळतं.", sample: "नमुना अटींवर वापरून पाहा",
    extension: "Chrome एक्स्टेन्शनने कोणत्याही साइटवर वापरा", download: "एक्स्टेन्शन डाउनलोड करा",
    steps: ["ते अनझिप करा.", "chrome://extensions उघडा आणि Developer mode चालू करा.", "“Load unpacked” दाबा आणि अनझिप केलेलं फोल्डर निवडा.", "अटी असलेलं कोणतंही पेज उघडा आणि Yaani चं बटण दाबा."],
    demos: { loan: "₹80,000 चं कर्ज, ज्यात फी आधीच कापली जाते", gym: "जिमचा प्लॅन, जो सोडायला पैसे लागतात", agreement: "तेच कर्ज, एका मोठ्या करारात" },
    foot: [
      "Udaan, Dumroo आणि वरचे कर्जाचे आकडे या डेमोसाठी बनवलेले आहेत. आवाज, बोलणं आणि पारख Sarvam ची आहे. तपासणीत प्रत्येक हिशोब कोड करतो, AI मॉडेल नाही. सारांशात ज्याची संख्या त्याच्या ओळीत नाही, असा मुद्दा ठेवला जात नाही.",
      "एखाद्याला समजलं याचा पुरावा Yaani दाखवते. तो कायदेशीर पुरावा नाही, आणि सही करायची की नाही हे Yaani कधीच सांगत नाही.",
    ],
    privacy: "Yaani काय वाचते आणि काय ठेवते (इंग्रजीत)",
  },
};

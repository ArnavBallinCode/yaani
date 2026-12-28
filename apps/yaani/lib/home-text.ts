import type { SummaryLang } from "./summary-view";

export interface HomeText {
  readonly language: string;
  readonly title: string; readonly lead: string; readonly voice: string; readonly watch: string;
  readonly demo: string; readonly how: string; readonly tools: string; readonly evidence: string; readonly sampleLoan: string;
  readonly outcome: string; readonly outcomeSub: string; readonly compare: string;
  readonly sarvam: string; readonly sarvamSub: string; readonly evidenceSub: string; readonly listen: string; readonly results: string; readonly study: string;
  readonly fullLoan: string; readonly examples: string; readonly fictional: string;
  readonly opening: {
    readonly ask: (borrowed: string) => string; readonly same: string; readonly yes: string; readonly right: string;
    readonly wrong: (borrowed: string) => string; readonly cut: (fee: string) => string; readonly that: string; readonly reaches: string; readonly again: string;
    readonly agree: string; readonly agreed: string; readonly signed: string; readonly open: string; readonly pressed: string; readonly locked: string; readonly clause: string;
  };
  readonly yesTitle: string; readonly yesSub: string; readonly answers: readonly (readonly [said: string, then: string])[]; readonly widget: string;
  readonly counted: (counts: { readonly finished: number; readonly guessed: number; readonly understood: number }) => string;
  readonly story: { title: string; about: string; short: string; field: string; chapters: string };
  readonly filmTitle: string; readonly filmSub: string; readonly transcript: string; readonly film: readonly string[];
  readonly toolsTitle: string;
  readonly emphasis: string;
  readonly check: string;
  readonly examplesNav: string;
  readonly examplesTitle: string;
  readonly examplesHint: string;
  readonly languages: string;
  readonly reminder: string;
  readonly reminderSub: string;
  readonly addTitle: string; readonly lock: string; readonly lockSub: string; readonly guide: string; readonly openPortal: string;
  readonly explain: string; readonly explainSub: string; readonly sample: string;
  readonly invite: string; readonly extension: string; readonly download: string; readonly steps: readonly string[];
  readonly demos: Readonly<Record<"loan" | "gym" | "agreement", string>>;
  readonly foot: readonly [string, string]; readonly privacy: string;
}

export const homeText: Record<SummaryLang, HomeText> = {
  en: {
    language: "Language",
    title: "Spot red flags in agreements.",
    emphasis: "red flags",
    lead: "Before you sign a loan, lease or subscription, hear the costly clauses in your language. Yaani points to the exact words and checks what they mean for your money.",
    check: "Check my agreement",
    examplesNav: "Examples",
    examplesTitle: "What are you agreeing to?",
    examplesHint: "Try a fictional example. No upload needed.",
    toolsTitle: "What do you need help with?",
    languages: "Read in {read} languages · Listen in {spoken}",
    reminder: "Hear the fee in your own voice",
    reminderSub: "Make a one-time voice reminder of the fee in the sample loan.",
    voice: "Try the spoken check", watch: "Watch the film",
    demo: "Try the loan demo", how: "How it works", tools: "Tools", evidence: "Evidence", sampleLoan: "Fictional loan",
    outcome: "What will you pay?", outcomeSub: "A smaller monthly payment can cost more over time. Compare the full cost of two loans.", compare: "Compare two offers",
    sarvam: "How Sarvam helps", sarvamSub: "Bulbul reads the terms, Saaras transcribes your answer and Prism checks its meaning. Code checks the maths.",
    listen: "Judge two spoken replies", evidenceSub: "See which answers Yaani accepts, where it asks again and what it gets wrong in our tests.",
    results: "See test results", study: "Join the loan study", fullLoan: "Open the full loan example", examples: "See example answers", fictional: "Fictional companies",
    opening: {
      ask: (borrowed) => `You borrow ${borrowed}. How much reaches your bank?`, same: "Same fee.", yes: "Yes, I understood", right: "That's right.",
      wrong: (borrowed) => `${borrowed} is what you borrow.`, cut: (fee) => `The ${fee} fee is cut before the money is sent.`, that: "यानी", reaches: ", what reaches your bank is", again: "Ask me with a different loan",
      agree: "I agree", agreed: "Agreed", signed: "This is a sample, so nothing was signed.", open: "You got the deposit right. The choice is yours.",
      pressed: "Still locked. Choose what reaches your bank.", locked: "Locked until you know what reaches your bank.", clause: "Part of a sample loan agreement",
    },
    yesTitle: "“Yes, I understood” doesn't count.",
    yesSub: "Could you cover a course fee with this loan? Speak or type in any of 11 languages. If you miss a fee, Yaani shows you the line and asks again with a different amount.",
    answers: [
      ["Yes, I understood.", "Asks again, kindly, for your own words."],
      ["₹3,600 will be short.", "That's right, and Yaani moves on."],
      ["Yes, it covers the fee.", "Explains that one point another way, then asks with different numbers, so repeating the answer doesn't work."],
      ["What's the interest rate?", "Shows the exact line of the terms. It never makes one up."],
    ],
    widget: "Try Yaani on a sample loan",
    counted: ({ finished, guessed, understood }) => `In ${finished} completed sample checks, the first guess was right in ${guessed} and both final questions were answered correctly in ${understood}. Counts may include repeat attempts and our own tests.`,
    story: {
      title: "What would you ask before signing?",
      about: "Compare two fictional loans. Then hear the question a first-time user asked about his policy in Hindi.",
      short: "Short version", field: "Watch the Hindi field test", chapters: "Chapters and transcript",
    },
    filmTitle: "Where did ₹3,600 go?", filmSub: "Follow a fictional ₹80,000 loan from the fine print to the amount that reaches your bank.",
    transcript: "Read the film transcript",
    film: [
      "Music plays. A fictional lender approves ₹80,000. Yaani highlights the agreement line that deducts a ₹3,600 processing fee before payment. The borrower receives ₹76,400.",
      "Each missed instalment costs ₹500. Yaani asks how much two missed payments would cost. “Yes, I understood” prompts another try. The borrower types ₹1,000 and can agree, take time to think or talk to a person.",
      "On a phone, the borrower checks the figures. The quoted annual rate is 22%. Including the fee, the annual rate is about 28.3%. Repaying ₹94,644 after receiving ₹76,400 costs ₹18,244. The results appear in English, Hindi and Marathi.",
      "Hear it. Before you sign. Yaani. Know before you agree.",
    ],
    addTitle: "Put it on your own page.",
    lock: "Lock the Agree button", lockSub: "Add your terms, approve the questions Yaani writes, and get a site key. After a pass, your server checks a one-time token.", guide: "See the setup guide", openPortal: "Open the portal",
    explain: "Or just explain the page", explainSub: "One line, no sign-up. Visitors get an “Explain this page” button.", sample: "Try it on sample terms",
    invite: "Try “Yes, I understood” first.",
    extension: "Try the Chrome extension", download: "Download the extension",
    steps: ["Unzip it.", "Open chrome://extensions and turn on Developer mode.", "Choose “Load unpacked” and pick the unzipped folder.", "Open any page with terms and press the Yaani button."],
    demos: { loan: "A ₹80,000 loan with a fee that's cut first", gym: "A gym plan that costs money to leave", agreement: "The same loan inside a longer contract to read and sign" },
    foot: [
      "Udaan, Dumroo and the loan figures are fictional. No money changes hands.",
      "Yaani shows evidence that someone understood. It isn't legal proof, and it never tells you whether to sign.",
    ],
    privacy: "What Yaani reads and keeps",
  },
  hi: {
    language: "भाषा",
    title: "समझौते में महँगी शर्तें पहचानिए।",
    emphasis: "महँगी शर्तें",
    lead: "फ़ोटो या PDF जोड़िए या शर्तें पेस्ट कीजिए। अपनी भाषा में फ़ीस और जुर्माने के बारे में सुनिए, असली पंक्तियाँ देखिए और जाँचिए कि आपने क्या समझा।",
    check: "अपना समझौता जाँचिए",
    examplesNav: "उदाहरण",
    examplesTitle: "आप किस बात के लिए हाँ कह रहे हैं?",
    examplesHint: "कोई काल्पनिक उदाहरण चुनिए। फ़ाइल की ज़रूरत नहीं है।",
    toolsTitle: "आपको किस काम में मदद चाहिए?",
    languages: "{read} भाषाओं में पढ़िए · {spoken} में सुनिए",
    reminder: "अपनी आवाज़ में फ़ीस सुनिए",
    reminderSub: "नमूना लोन की फ़ीस याद रखने के लिए एक बार अपनी आवाज़ में रिमाइंडर बनाइए।",
    voice: "बोलकर जाँच आज़माइए", watch: "फ़िल्म देखिए",
    demo: "लोन का डेमो आज़माइए", how: "कैसे काम करती है", tools: "साधन", evidence: "जाँच के नतीजे", sampleLoan: "काल्पनिक लोन",
    outcome: "कितना चुकाना होगा?", outcomeSub: "छोटी किस्त वाला लोन भी महँगा पड़ सकता है। दो लोन की पूरी लागत की तुलना कीजिए।", compare: "दो ऑफ़र की तुलना कीजिए",
    sarvam: "Sarvam कैसे मदद करता है", sarvamSub: "Bulbul शर्तें पढ़कर सुनाता है, Saaras आपका जवाब लिखता है और Prism उसका मतलब जाँचता है। हिसाब कोड जाँचता है।",
    listen: "दो जवाब सुनकर परखें", evidenceSub: "देखिए कि हमारी जाँच में Yaani ने कौन-से जवाब माने, कब दोबारा पूछा और कहाँ गलती की।",
    results: "नतीजे देखिए (अंग्रेज़ी में)", study: "लोन के अध्ययन में भाग लीजिए", fullLoan: "लोन का पूरा उदाहरण खोलिए", examples: "जवाबों के उदाहरण देखिए", fictional: "काल्पनिक कंपनियाँ",
    opening: {
      ask: (borrowed) => `आपने ${borrowed} का लोन लिया। आपके खाते में कितने पैसे आएँगे?`, same: "फ़ीस वही है।", yes: "हाँ, समझ आ गया", right: "सही जवाब।",
      wrong: (borrowed) => `${borrowed} तो लोन की रकम है।`, cut: (fee) => `पैसे भेजने से पहले ${fee} की फ़ीस कट जाती है।`, that: "यानी", reaches: ", आपके खाते में आएँगे", again: "दूसरे लोन के साथ पूछिए",
      agree: "मंज़ूर है", agreed: "मंज़ूर हो गया", signed: "यह सिर्फ़ नमूना है, इसलिए कुछ साइन नहीं हुआ।", open: "रकम सही है। अब फ़ैसला आपका है।",
      pressed: "अभी बटन बंद है। खाते में कितने पैसे आएँगे?", locked: "जब तक आप नहीं जानते कि खाते में कितना आएगा, यह बंद रहेगा।", clause: "लोन के एक नमूना समझौते का हिस्सा",
    },
    yesTitle: "“हाँ, समझ आ गया” काफ़ी नहीं है।",
    yesSub: "क्या लोन से कोर्स की पूरी फ़ीस भर पाएँगे? 11 भाषाओं में से किसी में भी बोलकर या लिखकर जवाब दीजिए। कोई फ़ीस छूट गई तो Yaani उसकी पंक्ति दिखाकर दूसरी रकम के साथ फिर पूछती है।",
    answers: [
      ["हाँ, समझ आ गया।", "Yaani प्यार से फिर पूछती है, ताकि आप अपने शब्दों में बताएँ।"],
      ["₹3,600 कम पड़ेंगे।", "सही जवाब, और Yaani आगे बढ़ती है।"],
      ["हाँ, उतने में फ़ीस भर जाएगी।", "वही बात दूसरे तरीके से समझाती है, फिर अलग रकम के साथ पूछती है। इसलिए रटा हुआ जवाब नहीं चलता।"],
      ["ब्याज की दर कितनी है?", "शर्तों की वही पंक्ति दिखाती है। अपने मन से कुछ नहीं बनाती।"],
    ],
    widget: "नमूना लोन पर Yaani आज़माइए",
    counted: ({ finished, guessed, understood }) => `इस नमूना लोन पर ${finished} जाँचें पूरी हुई हैं। पहला अंदाज़ा ${guessed} बार सही निकला। आख़िर में ${understood} बार दोनों जवाब सही थे। इनमें दोबारा की गई कोशिशें और हमारी अपनी जाँचें भी हो सकती हैं।`,
    story: {
      title: "साइन करने से पहले आप क्या पूछेंगे?",
      about: "दो काल्पनिक लोन की तुलना कीजिए। फिर सुनिए कि पहली बार Yaani इस्तेमाल करने वाले एक व्यक्ति ने अपनी पॉलिसी के बारे में क्या पूछा।",
      short: "छोटी फ़िल्म", field: "हिन्दी में पहला अनुभव देखिए", chapters: "फ़िल्म के हिस्से और लिखित रूप",
    },
    filmTitle: "₹3,600 कहाँ गए?", filmSub: "एक बनावटी ₹80,000 के लोन में देखिए कि बारीक अक्षरों से लेकर आपके खाते तक क्या होता है। फ़िल्म अंग्रेज़ी में है।",
    transcript: "फ़िल्म में क्या है, पढ़िए",
    film: [
      "संगीत बजता है। एक बनावटी कंपनी ₹80,000 का लोन मंज़ूर करती है। Yaani समझौते की वह पंक्ति दिखाती है जिससे पहले ही ₹3,600 की प्रोसेसिंग फ़ीस कट जाती है। लोन लेने वाले को ₹76,400 मिलते हैं।",
      "हर छूटी किस्त पर ₹500 लगते हैं। Yaani पूछती है कि दो किस्तें छूटने पर कितना लगेगा। “हाँ, समझ आ गया” कहने पर वह फिर पूछती है। लोन लेने वाला ₹1,000 लिखता है। अब वह हाँ कह सकता है, सोचने का समय ले सकता है या किसी से बात कर सकता है।",
      "फ़ोन पर वह सारे आँकड़े देखता है। बताई गई सालाना दर 22% है। फ़ीस जोड़ने पर यह क़रीब 28.3% होती है। ₹76,400 पाकर ₹94,644 चुकाने का ख़र्च ₹18,244 है। नतीजे अंग्रेज़ी, हिंदी और मराठी में दिखते हैं।",
      "सुनिए। साइन करने से पहले। Yaani. हाँ कहने से पहले जानिए।",
    ],
    addTitle: "इसे अपनी वेबसाइट पर लगाइए।",
    lock: "“मंज़ूर है” बटन को लॉक कीजिए", lockSub: "अपनी शर्तें जोड़िए, Yaani के लिखे सवाल मंज़ूर कीजिए और साइट की (site key) पाइए। ग्राहक के समझ लेने पर आपका सर्वर एक बार चलने वाला टोकन जाँचता है।", guide: "लगाने का तरीका देखिए (अंग्रेज़ी में)", openPortal: "पोर्टल खोलिए",
    explain: "या सिर्फ़ पेज को समझाइए", explainSub: "बस एक लाइन, कोई साइन-अप नहीं। आने वालों को “यह पेज समझाइए” का बटन मिलता है।", sample: "नमूना शर्तों पर आज़माइए",
    invite: "पहले “हाँ, समझ आ गया” दबाकर देखिए।",
    extension: "Chrome एक्सटेंशन आज़माएँ", download: "एक्सटेंशन डाउनलोड कीजिए",
    steps: ["उसे अनज़िप कीजिए।", "chrome://extensions खोलिए और Developer mode चालू कीजिए।", "“Load unpacked” दबाइए और अनज़िप किया फ़ोल्डर चुनिए।", "शर्तों वाला कोई भी पेज खोलिए और Yaani का बटन दबाइए।"],
    demos: { loan: "₹80,000 का लोन, जिसमें फ़ीस पहले ही कट जाती है", gym: "जिम का प्लान, जिसे छोड़ने पर पैसे लगते हैं", agreement: "वही लोन, एक लंबे समझौते के अंदर" },
    foot: [
      "Udaan, Dumroo और लोन के आँकड़े काल्पनिक हैं। पैसों का कोई लेनदेन नहीं होता।",
      "Yaani दिखाती है कि किसी ने बात समझी। यह कानूनी सबूत नहीं है, और Yaani कभी नहीं कहती कि साइन करें या नहीं।",
    ],
    privacy: "Yaani क्या पढ़ती और रखती है (अंग्रेज़ी में)",
  },
  mr: {
    language: "भाषा",
    title: "करारातल्या खर्चाच्या अटी ओळखा.",
    emphasis: "खर्चाच्या अटी",
    lead: "फोटो किंवा PDF जोडा किंवा अटी पेस्ट करा. तुमच्या भाषेत फी आणि दंडाबद्दल ऐका, मूळ ओळी पाहा आणि काय समजलं ते तपासा.",
    check: "माझा करार तपासा",
    examplesNav: "उदाहरणे",
    examplesTitle: "तुम्ही कशाला हो म्हणत आहात?",
    examplesHint: "काल्पनिक उदाहरण निवडा. फाइलची गरज नाही.",
    toolsTitle: "तुम्हाला कशासाठी मदत हवी आहे?",
    languages: "{read} भाषांत वाचा · {spoken} भाषांत ऐका",
    reminder: "स्वतःच्या आवाजात फी ऐका",
    reminderSub: "नमुना कर्जाची फी लक्षात ठेवण्यासाठी एकदा स्वतःच्या आवाजात स्मरणपत्र बनवा.",
    voice: "बोलून तपासणी करून पाहा", watch: "फिल्म पाहा",
    demo: "कर्जाचा डेमो पाहा", how: "कसं काम करतं", tools: "साधनं", evidence: "चाचणीचे निकाल", sampleLoan: "काल्पनिक कर्ज",
    outcome: "किती फेडावं लागेल?", outcomeSub: "कमी हप्त्याचं कर्जही महाग पडू शकतं. दोन कर्जांच्या एकूण खर्चाची तुलना करा.", compare: "दोन ऑफरची तुलना करा",
    sarvam: "Sarvam कशी मदत करतं", sarvamSub: "Bulbul अटी वाचून दाखवतं, Saaras तुमचं उत्तर लिहून घेतं आणि Prism त्याचा अर्थ तपासतं. हिशोब कोड तपासतो.",
    listen: "दोन उत्तरं ऐकून तपासा", evidenceSub: "आमच्या चाचणीत Yaani ने कोणती उत्तरं स्वीकारली, कधी पुन्हा विचारलं आणि कुठे चूक झाली ते पाहा.",
    results: "निकाल पाहा (इंग्रजीत)", study: "कर्जाच्या अभ्यासात सहभागी व्हा", fullLoan: "कर्जाचं पूर्ण उदाहरण उघडा", examples: "उत्तरांची उदाहरणं पाहा", fictional: "काल्पनिक कंपन्या",
    opening: {
      ask: (borrowed) => `तुम्ही ${borrowed} चं कर्ज घेतलं. तुमच्या खात्यात किती पैसे येतील?`, same: "फी तीच आहे.", yes: "हो, समजलं", right: "बरोबर.",
      wrong: (borrowed) => `${borrowed} ही तर कर्जाची रक्कम आहे.`, cut: (fee) => `पैसे पाठवण्याआधी ${fee} फी कापली जाते.`, that: "म्हणजे", reaches: ", तुमच्या खात्यात येतील", again: "दुसऱ्या कर्जासह विचारा",
      agree: "मान्य आहे", agreed: "मान्य केलं", signed: "हा फक्त नमुना आहे, त्यामुळे कशावरही सही झालेली नाही.", open: "रक्कम बरोबर आहे. आता निर्णय तुमचा.",
      pressed: "बटण अजून बंद आहे. खात्यात किती पैसे येतील?", locked: "खात्यात किती येईल हे कळेपर्यंत हे बंद राहील.", clause: "कर्जाच्या नमुना कराराचा भाग",
    },
    yesTitle: "“हो, समजलं” पुरेसं नाही.",
    yesSub: "कर्जातून कोर्सची पूर्ण फी भरता येईल का? 11 भाषांपैकी कोणत्याही भाषेत बोलून किंवा लिहून उत्तर द्या. एखादी फी नजरेतून सुटली तर Yaani ती ओळ दाखवते आणि वेगळी रक्कम घेऊन पुन्हा विचारते.",
    answers: [
      ["हो, समजलं.", "Yaani प्रेमाने पुन्हा विचारते, म्हणजे तुम्ही तुमच्या शब्दांत सांगाल."],
      ["₹3,600 कमी पडतील.", "बरोबर, आणि Yaani पुढे जाते."],
      ["हो, तेवढ्यात फी भागेल.", "तीच गोष्ट वेगळ्या पद्धतीने समजावते आणि वेगळ्या रकमेसह विचारते. त्यामुळे पाठ केलेलं उत्तर चालत नाही."],
      ["व्याजदर किती आहे?", "अटींमधली नेमकी ओळ दाखवते. स्वतःहून काहीही बनवत नाही."],
    ],
    widget: "नमुना कर्जावर Yaani वापरून पाहा",
    counted: ({ finished, guessed, understood }) => `या नमुना कर्जावर ${finished} तपासण्या पूर्ण झाल्या आहेत. पहिला अंदाज ${guessed} वेळा बरोबर ठरला. शेवटी ${understood} वेळा दोन्ही उत्तरं बरोबर होती. यात पुन्हा केलेले प्रयत्न आणि आमच्या स्वतःच्या चाचण्याही असू शकतात.`,
    story: {
      title: "सही करण्याआधी तुम्ही काय विचाराल?",
      about: "दोन काल्पनिक कर्जांची तुलना करा. मग पहिल्यांदा Yaani वापरणाऱ्या व्यक्तीने आपल्या पॉलिसीबद्दल हिंदीत काय विचारलं ते ऐका.",
      short: "छोटी चित्रफीत", field: "हिंदीतील पहिला अनुभव पाहा", chapters: "भाग निवडा किंवा मजकूर वाचा",
    },
    filmTitle: "₹3,600 कुठे गेले?", filmSub: "एका काल्पनिक ₹80,000 च्या कर्जात बारीक अक्षरांपासून तुमच्या खात्यापर्यंत काय होतं ते पाहा. फिल्म इंग्रजीत आहे.",
    transcript: "फिल्ममध्ये काय आहे ते वाचा",
    film: [
      "संगीत वाजतं. एक काल्पनिक कंपनी ₹80,000 चं कर्ज मंजूर करते. Yaani करारातली ती ओळ दाखवते, जिच्यामुळे आधीच ₹3,600 प्रोसेसिंग फी कापली जाते. कर्ज घेणाऱ्याला ₹76,400 मिळतात.",
      "प्रत्येक चुकलेल्या हप्त्यावर ₹500 लागतात. दोन हप्ते चुकले तर किती लागतील, असं Yaani विचारते. “हो, समजलं” म्हटल्यावर ती पुन्हा विचारते. कर्ज घेणारा ₹1,000 लिहितो. आता तो हो म्हणू शकतो, विचार करायला वेळ घेऊ शकतो किंवा कोणाशी बोलू शकतो.",
      "फोनवर तो सगळे आकडे पाहतो. सांगितलेला वार्षिक दर 22% आहे. फी धरली तर तो सुमारे 28.3% होतो. ₹76,400 मिळून ₹94,644 फेडण्याचा खर्च ₹18,244 आहे. निकाल इंग्रजी, हिंदी आणि मराठीत दिसतात.",
      "ऐका. सही करण्याआधी. Yaani. हो म्हणण्याआधी जाणून घ्या.",
    ],
    addTitle: "तुमच्या वेबसाइटवर लावा.",
    lock: "“मान्य आहे” बटण लॉक करा", lockSub: "तुमच्या अटी जोडा, Yaani ने लिहिलेले प्रश्न मंजूर करा आणि साइट की (site key) मिळवा. ग्राहकाला समजल्यावर तुमचा सर्व्हर एकदाच चालणारं टोकन तपासतो.", guide: "लावण्याची पद्धत पाहा (इंग्रजीत)", openPortal: "पोर्टल उघडा",
    explain: "किंवा फक्त पेज समजावा", explainSub: "फक्त एक ओळ, साइन-अप नाही. येणाऱ्यांना “हे पेज समजावा” असं बटण मिळतं.", sample: "नमुना अटींवर वापरून पाहा",
    invite: "आधी “हो, समजलं” दाबून पाहा.",
    extension: "Chrome एक्स्टेन्शन वापरून पाहा", download: "एक्स्टेन्शन डाउनलोड करा",
    steps: ["ते अनझिप करा.", "chrome://extensions उघडा आणि Developer mode चालू करा.", "“Load unpacked” दाबा आणि अनझिप केलेलं फोल्डर निवडा.", "अटी असलेलं कोणतंही पेज उघडा आणि Yaani चं बटण दाबा."],
    demos: { loan: "₹80,000 चं कर्ज, ज्यात फी आधीच कापली जाते", gym: "जिमचा प्लॅन, जो सोडायला पैसे लागतात", agreement: "तेच कर्ज, एका मोठ्या करारात" },
    foot: [
      "Udaan, Dumroo आणि कर्जाचे आकडे काल्पनिक आहेत. पैशांचा कोणताही व्यवहार होत नाही.",
      "एखाद्याला समजलं याचा पुरावा Yaani दाखवते. तो कायदेशीर पुरावा नाही, आणि सही करायची की नाही हे Yaani कधीच सांगत नाही.",
    ],
    privacy: "Yaani काय वाचते आणि काय ठेवते (इंग्रजीत)",
  },
};

import type { SummaryLang } from "@/lib/summary-view";

type Text = Record<SummaryLang, string>;
const tr = (en: string, hi: string, mr: string): Text => ({ en, hi, mr });
const repo = "https://github.com/ArnavBallinCode/yaani/blob/main/";
const lib = repo + "apps/yaani/lib/";

export const dubbing = {
  reminder: tr("Try a reminder in your own voice", "अपनी आवाज़ में फ़ीस सुनें", "तुमच्याच आवाजात फी ऐका"),
  title: tr("Can a dub change the cost?", "क्या डबिंग में रकम बदल सकती है?", "डबिंगमध्ये रक्कम बदलू शकते का?"),
  intro: tr(
    "Content Studio dubbed our English guide into Hindi. We kept the Hindi amounts and replaced one unclear line with Bulbul.",
    "Content Studio ने हमारी अंग्रेज़ी गाइड की हिंदी में डबिंग की। रकम सही थी। एक वाक्य साफ़ नहीं था, इसलिए उसे Bulbul से दोबारा रिकॉर्ड किया।",
    "Content Studio ने इंग्रजी मार्गदर्शक व्हिडिओचं हिंदीत डबिंग केलं. रकमा बरोबर होत्या. एक वाक्य स्पष्ट नव्हतं म्हणून ते Bulbul ने पुन्हा वाचलं.",
  ),
  check: tr(
    "The first Marathi dub changed the deposit in the second example. We rejected it and used Bulbul for the Marathi recording. Switch language to compare the same moment.",
    "पहली मराठी डबिंग में दूसरे उदाहरण की रकम बदल गई थी। हमने उसे हटाकर मराठी में पूरा संवाद Bulbul से रिकॉर्ड किया। भाषा बदलकर वही हिस्सा सुनिए।",
    "पहिल्या मराठी डबिंगमध्ये दुसऱ्या उदाहरणाची रक्कम बदलली होती. ती आवृत्ती न वापरता आम्ही सगळा मराठी मजकूर Bulbul कडून वाचून घेतला. भाषा बदलून तोच भाग ऐका.",
  ),
  labels: {
    en: tr("English original", "अंग्रेज़ी मूल", "मूळ इंग्रजी"),
    hi: tr("Hindi dub", "हिंदी डबिंग", "हिंदी डबिंग"),
    mr: tr("Marathi recording", "मराठी रिकॉर्डिंग", "मराठी ध्वनिमुद्रण"),
  },
  jump: tr("Play the second example", "दूसरा उदाहरण सुनिए", "दुसरं उदाहरण ऐका"),
  fail: tr("Video unavailable. You can still read the script.", "वीडियो उपलब्ध नहीं है। संवाद पढ़ सकते हैं।", "व्हिडिओ उपलब्ध नाही. मजकूर वाचता येईल."),
  method: tr("See the dubbing review", "डबिंग की जाँच देखें", "डबिंगची तपासणी पाहा"),
  more: tr("Where else does Sarvam help?", "Sarvam और कहाँ काम आता है?", "Sarvam आणखी कुठे मदत करतं?"),
  code: tr("Code", "कोड", "कोड"),
};

export const uses = [
  {
    name: "Sarvam 105B · Document AI",
    title: tr("Find the costly lines", "खर्च वाली शर्तें खोजिए", "खर्चाच्या अटी शोधा"),
    about: tr(
      "Document AI reads a photo or scan. Sarvam 105B picks terms that could cost you money. Use a fictional sample to see each explanation beside its source.",
      "Document AI फ़ोटो या स्कैन पढ़ता है। Sarvam 105B खर्च वाली शर्तें ढूँढता है। काल्पनिक उदाहरण में हर बात का मूल वाक्य देखिए।",
      "Document AI फोटो किंवा स्कॅन वाचतं. Sarvam 105B खर्चाच्या अटी निवडतं. काल्पनिक उदाहरणात प्रत्येक मुद्द्याचं मूळ वाक्य पाहा.",
    ),
    action: tr("Read the text", "मूल पाठ पढ़िए", "मजकूर वाचा"),
    scan: tr("Try a scan", "स्कैन आज़माएँ", "स्कॅन वापरून पाहा"),
    to: "/read?sample=1", code: ["paper", "summary"],
  },
  {
    name: "Mayura · Sarvam Translate",
    title: tr("Change the language", "भाषा बदलिए", "भाषा बदला"),
    about: tr(
      "Try Bengali. Yaani starts with Sarvam Translate for lines with numbers and Mayura for the rest. Compare each explanation with the original quote.",
      "बांग्ला चुनिए। अंक वाली पंक्तियों के लिए यानी पहले Sarvam Translate और बाक़ी के लिए Mayura आज़माता है। हर बात को मूल वाक्य से मिलाइए।",
      "बंगाली निवडा. आकडे असलेल्या ओळींसाठी यानी आधी Sarvam Translate वापरतं. इतर ओळींसाठी आधी Mayura वापरतं. प्रत्येक मुद्दा मूळ वाक्याशी जुळतो का ते पाहा.",
    ),
    action: tr("Choose a language", "भाषा चुनिए", "भाषा निवडा"),
    listen: tr("Hear a saved example", "एक मिसाल सुनिए", "एक उदाहरण ऐका"),
    to: "/read?sample=1", code: ["summary-more"],
  },
  {
    name: "Dictate · Token Factory",
    title: tr("Check a seller’s promise", "वादा जाँचिए", "वचन तपासा"),
    about: tr(
      "Dictate tidies a spoken promise. You review it before comparison. When the first reader finds no supporting line, Gemma on Token Factory can check the paper again.",
      "Dictate बोले गए वादे को साफ़ लिखता है। मिलान से पहले आप उसे देख सकते हैं। पहली बार कोई पंक्ति न मिले तो Token Factory पर Gemma दस्तावेज़ दोबारा जाँच सकता है।",
      "Dictate बोललेलं वचन नीट लिहितं. तुलना करण्यापूर्वी तुम्ही ते तपासू शकता. पहिल्यांदा आधार देणारं वाक्य न मिळाल्यास Token Factory वर Gemma कागदपत्र पुन्हा तपासू शकतं.",
    ),
    action: tr("Compare with the paper", "काग़ज़ से मिलाइए", "कागदाशी तुलना करा"),
    to: "/compare", code: ["compare"],
  },
  {
    name: "Voice Agents · Prism",
    title: tr("Practise a difficult call", "कॉल का अभ्यास कीजिए", "फोनवर बोलण्याचा सराव करा"),
    about: tr(
      "Ask a fictional agent what gets deducted first. Live calls are limited. When you type instead, the agent follows a script, and Prism tells Yaani which hidden cost you asked about.",
      "काल्पनिक एजेंट से पूछिए कि पहले क्या कटेगा। लाइव कॉल सीमित हैं। लिखकर अभ्यास करने पर एजेंट तय लाइनें बोलता है, और Prism बताता है कि आपने किस छुपे ख़र्च के बारे में पूछा।",
      "काल्पनिक एजंटला विचारा की आधी काय कापलं जाईल. थेट कॉल मर्यादित आहेत. लिहून सराव करताना एजंट ठरलेली वाक्यं बोलतो, आणि तुम्ही कोणत्या लपवलेल्या खर्चाबद्दल विचारलं ते Prism सांगतं.",
    ),
    action: tr("Open practice", "अभ्यास शुरू कीजिए", "सराव सुरू करा"),
    to: "/practice", code: ["practice-service", "practice-read"],
  },
  {
    name: "Cowork",
    title: tr("Can someone bluff?", "क्या कोई अंदाज़े से पास हो सकता है?", "अंदाज लावून पुढे जाता येतं का?"),
    about: tr(
      "A Cowork agent on Managed Agents writes plausible guesses to challenge a question. We publish the attempts that got through and the fixes. Cowork also drafted practice offers.",
      "Managed Agents पर Cowork ऐसे जवाब बनाता है जो सही लगते हैं। हमने बताया है कि कौन से अंदाज़े पास हो गए और हमने क्या सुधारा। Cowork ने अभ्यास के ऑफ़र भी लिखे।",
      "Managed Agents वर Cowork खरी वाटणारी उत्तरं लिहितं. कोणते अंदाज स्वीकारले गेले आणि आम्ही काय सुधारलं ते वाचा. Cowork ने सरावासाठी ऑफरही लिहिल्या.",
    ),
    action: tr("Inspect the attempts", "जवाब और नतीजे देखिए", "उत्तरं आणि निकाल पाहा"),
    to: repo + "docs/EVIDENCE.md#answers-made-up-to-trick-us", code: ["examiner"],
  },
].map(use => ({ ...use, files: use.code.map(name => ({ name, url: lib + name + ".ts" })) }));

export const dubReview = repo + "dubbing/README.md";

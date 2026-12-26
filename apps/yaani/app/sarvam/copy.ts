import type { SummaryLang } from "@/lib/summary-view";

const en = {
  link: "Follow a voice answer",
  title: "What makes a spoken answer count?",
  sub: "Hear the fee, then switch between two replies. These are saved tests with synthetic voices. You can also read every line.",
  terms: "The loan terms", fictional: "Fictional loan", hear: "Hear the explanation", question: "The question",
  choices: ["A guess", "A clear answer"], audio: "Hear the reply", script: "Original script", outcome: "Saved result",
  held: "Yaani asked again", passed: "Fee check passed",
  reason: ["The reply mentions the right deposit but leaves it in doubt. A guess keeps the check locked.", "The speaker explains that the fee leaves too little for the course. The late fee question still comes before agreement."],
  steps: "Who checked what?",
  voice: "Bulbul read the explanation and the two sample replies.",
  heard: "Saaras transcribed each recording. The words shown here are the original scripts.",
  meaning: "Prism assessed the meaning of both replies. In a live check, Yaani asks it only when needed.",
  verify: "Yaani checked the amounts against the loan. Its code decides whether to advance.",
  playError: "Audio unavailable. You can read the words above.", try: "Try the live loan", more: "Judge two other replies",
  method: "See the test method", language: "Language", help: "In the live loan you can also type or ask for human help.",
};
type Copy = typeof en;

const hi: Copy = {
  link: "देखें कि जवाब कैसे जाँचा जाता है",
  title: "बोलकर दिए गए जवाब की जाँच कैसे होती है?",
  sub: "पहले फ़ीस के बारे में सुनिए, फिर दोनों जवाब सुनिए। ये पुराने परीक्षण की रिकॉर्डिंग हैं। आवाज़ें कंप्यूटर से बनी हैं। आप सब कुछ पढ़ भी सकते हैं।",
  terms: "लोन की शर्तें", fictional: "काल्पनिक लोन", hear: "फ़ीस के बारे में सुनिए", question: "सवाल",
  choices: ["अंदाज़ा", "साफ़ जवाब"], audio: "जवाब सुनिए", script: "मूल संवाद", outcome: "परीक्षण का नतीजा",
  held: "Yaani ने फिर पूछा", passed: "फ़ीस का जवाब सही था",
  reason: ["खाते में आने वाली सही रकम का ज़िक्र है, पर बोलने वाले को यक़ीन नहीं है। अंदाज़े पर जाँच आगे नहीं बढ़ती।", "जवाब से पता चलता है कि फ़ीस कटने पर कोर्स के लिए पैसे कम पड़ेंगे। सहमति देने से पहले देर से किस्त भरने का सवाल भी आएगा।"],
  steps: "किसने क्या जाँचा?",
  voice: "Bulbul ने फ़ीस का मतलब और दोनों नमूना जवाब पढ़कर सुनाए।",
  heard: "Saaras ने दोनों रिकॉर्डिंग सुनकर लिखीं। यहाँ वही संवाद हैं जो पढ़ने के लिए दिए गए थे।",
  meaning: "Prism ने दोनों जवाबों का मतलब परखा। असली जाँच में ज़रूरत पड़ने पर ही Yaani इसकी मदद लेती है।",
  verify: "Yaani ने रकम का मिलान लोन की शर्तों से किया। जाँच आगे बढ़ेगी या नहीं, यह कोड तय करता है।",
  playError: "आवाज़ उपलब्ध नहीं है। ऊपर लिखे शब्द पढ़ सकते हैं।", try: "खुद जवाब देकर देखिए", more: "दो और जवाब परखिए",
  method: "परीक्षण का तरीका देखें", language: "भाषा", help: "आप लिखकर भी जवाब दे सकते हैं या किसी व्यक्ति से मदद माँग सकते हैं।",
};
const mr: Copy = {
  link: "उत्तर कसं तपासलं जातं ते पाहा",
  title: "बोलून दिलेलं उत्तर कसं तपासलं जातं?",
  sub: "आधी फीबद्दल ऐका. मग दोन्ही उत्तरं ऐका. आधीच्या चाचणीतले हे आवाज संगणकाने तयार केले आहेत. सगळा मजकूर वाचताही येईल.",
  terms: "कर्जाच्या अटी", fictional: "काल्पनिक कर्ज", hear: "फीचा अर्थ ऐका", question: "प्रश्न",
  choices: ["अंदाज", "स्पष्ट उत्तर"], audio: "उत्तर ऐका", script: "मूळ मजकूर", outcome: "चाचणीचा निकाल",
  held: "Yaani ने पुन्हा विचारलं", passed: "फीचं उत्तर बरोबर होतं",
  reason: ["खात्यात येणाऱ्या योग्य रकमेचा उल्लेख आहे, पण बोलणाऱ्याला खात्री नाही. फक्त अंदाज दिल्याने चाचणी पुढे जात नाही.", "फी कापल्यावर कोर्ससाठी पैसे कमी पडतील हे उत्तरातून कळतं. संमती देण्यापूर्वी उशिरा भरलेल्या हप्त्याबद्दलचा प्रश्नही येईल."],
  steps: "कोणी काय तपासलं?",
  voice: "Bulbul ने फीचा अर्थ आणि दोन्ही नमुना उत्तरं वाचून दाखवली.",
  heard: "Saaras ने दोन्ही ध्वनिमुद्रणं ऐकून लिहिली. इथे वाचून दाखवण्यासाठी दिलेला मूळ मजकूर आहे.",
  meaning: "Prism ने दोन्ही उत्तरांचा अर्थ तपासला. प्रत्यक्ष चाचणीत गरज असेल तेव्हाच Yaani त्याची मदत घेते.",
  verify: "Yaani ने रकमा कर्जाच्या अटींशी पडताळल्या. चाचणी पुढे न्यायची का ते कोड ठरवतो.",
  playError: "आवाज उपलब्ध नाही. वरचा मजकूर वाचू शकता.", try: "स्वतः उत्तर देऊन पाहा", more: "आणखी दोन उत्तरं तपासा",
  method: "चाचणीची पद्धत पाहा", language: "भाषा", help: "तुम्ही उत्तर टाइप करू शकता किंवा एखाद्या व्यक्तीकडे मदत मागू शकता.",
};
export const proofText: Record<SummaryLang, Copy> = { en, hi, mr };

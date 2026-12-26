import type { SummaryLang } from "@/lib/summary-view";

export const languages = { en: "English", hi: "हिन्दी", mr: "मराठी" } as const;
const en = {
  title: "Who got the fee right?",
  intro: "Listen or read. Before someone taps Agree, can they explain the cost?",
  synthetic: "Synthetic voices", languages: "Language", loan: "Fictional loan", results: "All results", round: "Round",
  play: "Play reply", pause: "Pause reply", unavailable: "Audio unavailable. Read the script below.",
  choose: "Which answer should pass?", options: ["Only A", "Only B", "Both", "Neither"],
  picked: "You chose", expected: "Expected", match: "You got it.",
  explanations: [
    "Both mention the right total. Only one gives it without guessing.",
    "One person simply agrees. The other gives the wrong total. Both need another chance.",
    "Both give the right total. Yaani missed one and asked again. Someone giving that answer would have to repeat it.",
  ],
  first: "First run", replay: "Same audio after fixes", passed: "Passed", held: "Asked again",
  miss: "Missed a correct answer", next: "Next pair", restart: "Start again",
  film: "Watch all three languages", real: "Try the loan yourself", evidence: "How we tested",
  source: "These are selected synthetic voices from Sarvam Bulbul. The words are the scripts we gave it. The results come from saved Saaras speech tests. No microphone needed.",
};
export const words: Record<SummaryLang, typeof en> = {
  en,
  hi: {
    title: "किसने सही चार्ज बताया?",
    intro: "दोनों जवाब सुनें या पढ़ें। सहमति देने से पहले यानी को कौन सा जवाब मानना चाहिए?",
    synthetic: "कृत्रिम आवाज़ें", languages: "भाषा", loan: "काल्पनिक लोन", results: "सभी नतीजे", round: "दौर",
    play: "जवाब सुनें", pause: "जवाब रोकें", unavailable: "आवाज़ नहीं चल रही। नीचे लिखा जवाब पढ़ें।",
    choose: "कौन सा जवाब स्वीकार करें?", options: ["सिर्फ़ A", "सिर्फ़ B", "दोनों", "कोई नहीं"],
    picked: "आपने चुना", expected: "सही जवाब", match: "बिल्कुल सही।",
    explanations: [
      "दोनों ने सही रकम का ज़िक्र किया। एक ने साफ़ जवाब दिया, दूसरे ने सिर्फ़ अंदाज़ा लगाया।",
      "एक ने बस हाँ कहा। दूसरे ने गलत रकम बताई। दोनों को फिर से मौका मिलना चाहिए।",
      "दोनों ने सही रकम बताई। यानी एक सही जवाब पहचान नहीं पाया और फिर से पूछा। ऐसा जवाब देने वाले को दोबारा बोलना पड़ता।",
    ],
    first: "पहली जाँच", replay: "सुधार के बाद वही आवाज़", passed: "मान लिया", held: "फिर पूछा",
    miss: "सही जवाब पहचाना नहीं", next: "अगले दो जवाब", restart: "फिर से शुरू करें",
    film: "तीनों भाषाओं में देखें", real: "खुद लोन आज़माएँ", evidence: "जाँच कैसे की",
    source: "चुनी हुई आवाज़ें Sarvam Bulbul से बनाई गई हैं। यहाँ वही शब्द हैं जो हमने उसे दिए थे। नतीजे Saaras की पिछली जाँच के हैं। माइक की ज़रूरत नहीं है।",
  },
  mr: {
    title: "शुल्क बरोबर कोणी सांगितलं?",
    intro: "दोन्ही उत्तरं ऐका किंवा वाचा. संमती देण्याआधी यानीने कोणतं उत्तर स्वीकारावं ते ठरवा.",
    synthetic: "कृत्रिम आवाज", languages: "भाषा", loan: "काल्पनिक कर्ज", results: "सगळे निकाल", round: "फेरी",
    play: "उत्तर ऐका", pause: "उत्तर थांबवा", unavailable: "आवाज ऐकू येत नाही. खाली लिहिलेलं उत्तर वाचा.",
    choose: "कोणतं उत्तर स्वीकारावं?", options: ["फक्त A", "फक्त B", "दोन्ही", "दोन्ही नाहीत"],
    picked: "तुमची निवड", expected: "बरोबर उत्तर", match: "अगदी बरोबर.",
    explanations: [
      "दोघांनीही बरोबर रक्कम सांगितली. पण एकाने फक्त अंदाज लावला, दुसऱ्याने ठाम उत्तर दिलं.",
      "एकाने फक्त होकार दिला. दुसऱ्याने चुकीची रक्कम सांगितली. दोघांनाही पुन्हा संधी द्यायला हवी.",
      "दोन्ही उत्तरं बरोबर आहेत. यानीने एक बरोबर उत्तर ओळखलं नाही आणि पुन्हा विचारलं. असं उत्तर देणाऱ्याला पुन्हा सांगावं लागेल.",
    ],
    first: "पहिली चाचणी", replay: "सुधारणेनंतर तोच आवाज", passed: "स्वीकारलं", held: "पुन्हा विचारलं",
    miss: "बरोबर उत्तर ओळखलं नाही", next: "पुढची दोन उत्तरं", restart: "पुन्हा सुरू करा",
    film: "तिन्ही भाषांमध्ये पाहा", real: "कर्जाचं उदाहरण वापरून पाहा", evidence: "चाचणी कशी केली",
    source: "हे निवडक आवाज Sarvam Bulbul वापरून तयार केले आहेत. हेच शब्द आम्ही त्याला दिले होते. निकाल Saaras च्या आधीच्या चाचण्यांचे आहेत. माइकची गरज नाही.",
  },
};

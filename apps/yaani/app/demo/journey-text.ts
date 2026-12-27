import type { SummaryLang } from "@/lib/summary-view";
import type { walkthrough } from "@/lib/walkthrough";

export function journeyText(lang: SummaryLang, demo: ReturnType<typeof walkthrough>) {
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const { borrowed, received, fee, cheaper, difference } = demo;
  return {
    name: tr("Fictional loan demo", "काल्पनिक लोन", "काल्पनिक कर्ज"),
    reminder: tr("Hear the fee in your own voice", "अपनी आवाज़ में फ़ीस सुनें", "तुमच्याच आवाजात फी ऐका"),
    live: tr("Live voice check", "बोलकर जाँच करें", "बोलून तपासा"),
    mode: tr("Prefer to speak or type?", "बोलकर या लिखकर जवाब दें", "बोलून किंवा टाइप करून उत्तर द्या"),
    progress: (step: number, total: number) => tr(`Step ${step} of ${total}`, `${total} में से चरण ${step}`, `${total} पैकी टप्पा ${step}`),
    examples: tr("All examples", "सभी उदाहरण", "सर्व उदाहरणे"),
    check: tr("Check my agreement", "अपना समझौता जाँचिए", "माझा करार तपासा"),
    cheaper: tr("Lower cost", "कम खर्च", "कमी खर्च"),
    tryAnother: tr("Compare again", "फिर तुलना करें", "पुन्हा तुलना करा"),
    steps: [
      {
        label: tr("Loan amount", "लोन की रकम", "कर्जाची रक्कम"),
        title: tr(`Your course costs ${borrowed}.`, `आपके कोर्स की फ़ीस ${borrowed} है।`, `तुमच्या कोर्सची फी ${borrowed} आहे.`),
        lead: tr(
          "Will this loan cover it? Choose what reaches your bank to unlock “I agree”.",
          "क्या लोन से पूरी फ़ीस भर पाएँगे? “मंज़ूर है” बटन खोलने के लिए रकम चुनिए।",
          "कर्जातून पूर्ण फी भरता येईल का? “मान्य आहे” बटण उघडण्यासाठी रक्कम निवडा.",
        ),
        next: tr("See how the fee works", "देखिए फ़ीस कैसे कटती है", "फी कशी कापली जाते ते पाहा"),
      },
      {
        label: tr("Fee", "फ़ीस", "फी"),
        title: tr(`You’re ${fee} short.`, `${fee} कम पड़ेंगे।`, `${fee} कमी पडतील.`),
        lead: demo.description,
        next: tr("Compare two offers", "दो ऑफ़र की तुलना करें", "दोन ऑफरची तुलना करा"),
      },
      {
        label: tr("Compare", "तुलना", "तुलना"),
        title: tr("Which loan costs less?", "कुल मिलाकर कौन सा लोन सस्ता है?", "एकूण कोणतं कर्ज स्वस्त आहे?"),
        lead: tr(
          `Both put ${received} in your bank. Compare the full cost with fixed payments and no extra charges.`,
          `दोनों में खाते में ${received} आएँगे। मान लीजिए किस्तें तय हैं और कोई और शुल्क नहीं है।`,
          `दोन्हींमध्ये खात्यात ${received} येतील. दर महिन्याचा हप्ता ठरलेला आहे आणि इतर शुल्क नाही असं समजा.`,
        ),
        next: tr("Ask the loan agent", "लोन एजेंट से पूछें", "कर्ज एजंटला विचारा"),
      },
      {
        label: tr("Ask the agent", "एजेंट से पूछें", "एजंटला विचारा"),
        title: tr("What would you ask the agent?", "हाँ कहने से पहले क्या पूछेंगे?", "हो म्हणण्याआधी काय विचाराल?"),
        lead: tr(
          "The agent wants a quick yes on offer A. Choose a question or type your own.",
          "एजेंट ऑफ़र A पर तुरंत हाँ चाहता है। कोई सवाल चुनिए या अपना सवाल लिखिए।",
          "एजंटला ऑफर A साठी लगेच होकार हवा आहे. एक प्रश्न निवडा किंवा स्वतःचा प्रश्न टाइप करा.",
        ),
        next: tr("See your comparison", "अपनी तुलना देखें", "तुमची तुलना पाहा"),
      },
      {
        label: tr("Your results", "नतीजे", "निकाल"),
        title: tr(`Offer ${cheaper} costs ${difference} less.`, `ऑफ़र ${cheaper} का खर्च ${difference} कम है।`, `ऑफर ${cheaper} चा खर्च ${difference} कमी आहे.`),
        lead: tr(
          `Both offers pay out ${received}. The smaller monthly payment lasts longer and costs more in total.`,
          `दोनों में ${received} मिलते हैं। छोटी किस्त ज़्यादा महीनों तक चलती है और कुल खर्च बढ़ जाता है।`,
          `दोन्ही ऑफरमध्ये ${received} मिळतात. छोटा हप्ता जास्त महिने भरावा लागतो आणि एकूण खर्च वाढतो.`,
        ),
      },
    ],
    recorded: tr("Recorded with Sarvam Bulbul", "सर्वम बुलबुल की रिकॉर्डिंग", "सर्वम बुलबुलचे ध्वनिमुद्रण"),
    retryAudio: tr("Retry audio", "फिर से सुनें", "पुन्हा ऐका"),
    payments: tr("Monthly payment × months", "हर महीने की किस्त × महीने", "दर महिन्याचा हप्ता × महिने"),
    picked: (offer: string) => tr(`You chose ${offer}.`, `आपने ऑफ़र ${offer} चुना।`, `तुम्ही ऑफर ${offer} निवडली.`),
    agent: tr("Scripted loan agent", "तय जवाब देने वाला लोन एजेंट", "ठरलेली उत्तरं देणारा कर्ज एजंट"),
    sources: tr("See the source lines", "मूल पंक्तियाँ देखें", "मूळ ओळी पाहा"),
    download: tr("Download the comparison", "तुलना डाउनलोड करें", "तुलना डाउनलोड करा"),
    negotiate: tr("Practise asking for a better offer", "बेहतर ऑफ़र माँगने का अभ्यास करें", "चांगली ऑफर मागण्याचा सराव करा"),
    film: tr("Watch the film", "फ़िल्म देखें", "चित्रफीत पाहा"),
    clips: tr(
      "Watch the fee and the retry in two 15-second clips",
      "फ़ीस और दोबारा पूछे गए सवाल की दो 15 सेकंड की क्लिप देखें (अंग्रेज़ी)",
      "फी आणि पुन्हा विचारलेला प्रश्न पाहा. 15 सेकंदांच्या दोन क्लिप (इंग्रजी)",
    ),
    evidence: tr("See test results", "जाँच के नतीजे देखें (अंग्रेज़ी)", "चाचणीचे निकाल पाहा (इंग्रजी)"),
    back: tr("Back", "पीछे जाएँ", "मागे जा"),
    restart: tr("Start again", "फिर से शुरू करें", "पुन्हा सुरू करा"),
    help: tr("For help, ask a person at the lender.", "मदद के लिए ऋणदाता से बात करें।", "मदतीसाठी कर्जदात्याशी बोला."),
  };
}

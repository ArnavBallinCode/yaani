import type { SummaryLang } from "@/lib/summary-view";

export function reminderWords(lang: SummaryLang) {
  const t = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  return {
    title: t("Hear the fee in your own voice", "अपनी आवाज़ में फ़ीस सुनें", "तुमच्याच आवाजात फी ऐका"),
    source: t("Fictional loan · Clause 2", "काल्पनिक लोन · शर्त 2", "काल्पनिक कर्ज · अट 2"),
    read: t("Read this aloud for 10–15 seconds", "इसे 10–15 सेकंड तक बोलकर पढ़ें", "हे 10–15 सेकंद मोठ्याने वाचा"),
    phrase: t(
      "Before I sign anything, I want to understand what I’ll actually get. I’ll check the fees, ask questions and take my time.",
      "साइन करने से पहले मुझे जानना है कि मेरे खाते में कितने पैसे आएँगे। पहले फ़ीस समझना और अपने सवाल पूछना ज़रूरी है।",
      "कुठल्याही कागदावर सही करण्याआधी मला प्रत्यक्षात किती पैसे मिळणार ते समजून घ्यायचं आहे. मी फी तपासेन आणि प्रश्न विचारेन."
    ),
    privacy: t(
      "Record only yourself. When you choose Create, Yaani checks credits using sample text first. One Sarvam account receives your clip for this reminder. Yaani saves no audio or voice profile.",
      "सिर्फ़ अपनी आवाज़ रिकॉर्ड करें। ‘मेरी आवाज़ में बनाएँ’ चुनने पर यानी पहले एक लिखे हुए वाक्य से क्रेडिट जाँचता है। फिर आपकी क्लिप सिर्फ़ एक Sarvam खाते को भेजी जाती है। यानी ऑडियो या आवाज़ की प्रोफ़ाइल सेव नहीं करता।",
      "फक्त स्वतःचा आवाज रेकॉर्ड करा. ‘माझ्या आवाजात बनवा’ निवडल्यावर यानी आधी एका लिखित वाक्याने क्रेडिट तपासते. मग तुमची क्लिप फक्त एकाच Sarvam खात्यावर पाठवली जाते. यानी ऑडिओ किंवा आवाजाची प्रोफाइल ठेवत नाही."
    ),
    consent: t("This is my voice. I agree to this one-time AI voice copy.", "यह मेरी आवाज़ है। एक बार इसकी AI कॉपी बनाने की मेरी अनुमति है।", "हा माझा आवाज आहे. त्याची एकदा AI प्रत बनवायला माझी परवानगी आहे."),
    preparing: t("Preparing your preview…", "रिकॉर्डिंग तैयार हो रही है…", "रेकॉर्डिंग तयार होत आहे…"),
    record: t("Record my voice", "मेरी आवाज़ रिकॉर्ड करें", "माझा आवाज रेकॉर्ड करा"),
    stop: t("Stop recording", "रिकॉर्डिंग रोकें", "रेकॉर्डिंग थांबवा"),
    listening: t("Listening", "सुन रहे हैं", "ऐकत आहोत"),
    allow: t("Allow microphone access to start.", "शुरू करने के लिए माइक की अनुमति दें।", "सुरू करण्यासाठी माइकची परवानगी द्या."),
    preview: t("Your recording · only on this device", "आपकी रिकॉर्डिंग · सिर्फ़ इस डिवाइस पर", "तुमचे रेकॉर्डिंग · फक्त या डिव्हाइसवर"),
    create: t("Create my reminder", "मेरी आवाज़ में बनाएँ", "माझ्या आवाजात बनवा"),
    checking: t("Checking availability with text only…", "सिर्फ़ टेक्स्ट से उपलब्धता जाँच रहे हैं…", "फक्त मजकूर वापरून उपलब्धता तपासत आहोत…"),
    unavailable: t(
      "The Sarvam check failed. Your recording stayed on this device. Try later or continue by typing.",
      "Sarvam की जाँच पूरी नहीं हुई। आपकी रिकॉर्डिंग इसी डिवाइस पर है। बाद में कोशिश करें या टाइप करें।",
      "Sarvam ची तपासणी पूर्ण झाली नाही. तुमचे रेकॉर्डिंग याच डिव्हाइसवर आहे. नंतर प्रयत्न करा किंवा टाइप करा."
    ),
    waiting: t("Creating the voice and checking the fee…", "आवाज़ बना रहे हैं और फ़ीस जाँच रहे हैं…", "आवाज बनवत आहोत आणि फी तपासत आहोत…"),
    output: t("AI reminder · made with Sarvam", "AI रिमाइंडर · Sarvam से बनाया", "AI स्मरणपत्र · Sarvam ने तयार केले"),
    save: t("Save reminder", "रिमाइंडर सेव करें", "स्मरणपत्र जतन करा"),
    clear: t("Clear and start over", "हटाकर दोबारा शुरू करें", "हटवून पुन्हा सुरू करा"),
    short: t("Record 5–15 seconds of clear speech and try again.", "5–15 सेकंड साफ़ बोलकर फिर कोशिश करें।", "5–15 सेकंद स्पष्ट बोलून पुन्हा प्रयत्न करा."),
    blocked: t("Microphone unavailable. Read the reminder or try the loan by typing.", "माइक उपलब्ध नहीं है। रिमाइंडर पढ़ें या टाइप करके लोन आज़माएँ।", "माइक उपलब्ध नाही. स्मरणपत्र वाचा किंवा टाइप करून कर्ज तपासा."),
    failed: t("We couldn’t create or verify the Sarvam audio. You can read the reminder or continue by typing.", "Sarvam का ऑडियो बन या जाँच नहीं पाया। रिमाइंडर पढ़ें या टाइप करके आगे बढ़ें।", "Sarvam चा आवाज तयार किंवा तपासता आला नाही. स्मरणपत्र वाचा किंवा टाइप करून पुढे जा."),
    limited: t("Voice limit reached. Try later or continue by typing.", "आवाज़ की सीमा पूरी हुई। बाद में कोशिश करें या टाइप करें।", "आवाजाची मर्यादा संपली. नंतर प्रयत्न करा किंवा टाइप करा."),
    type: t("Try the loan by typing", "टाइप करके लोन आज़माएँ", "टाइप करून कर्ज तपासा"),
    back: t("Loan walkthrough", "लोन का उदाहरण", "कर्जाचे उदाहरण"),
  };
}

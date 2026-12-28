import type { CheckLang } from "@yaani/core";

// Display only. A hint can explain a clarification, never supply a verdict.
export const loanHints: Record<CheckLang, { course: string; deposit: string; estimate: string }> = {
  en: { course: "Course fee", deposit: "In your account", estimate: "Thanks for the estimate. We need one figure to check the cost." },
  hi: { course: "कोर्स की फ़ीस", deposit: "खाते में आएँगे", estimate: "अंदाज़ा बताने के लिए शुक्रिया। खर्च जाँचने के लिए एक सही रकम चाहिए।" },
  mr: { course: "कोर्सची फी", deposit: "खात्यात येतील", estimate: "अंदाज सांगितल्याबद्दल धन्यवाद. खर्च तपासण्यासाठी एक नेमकी रक्कम हवी." },
  bn: { course: "কোর্সের ফি", deposit: "অ্যাকাউন্টে আসবে", estimate: "আন্দাজ করা ভালো শুরু। খরচ যাচাই করতে টাকায় একটি নির্দিষ্ট অঙ্ক বলুন।" },
  gu: { course: "કોર્સની ફી", deposit: "ખાતામાં આવશે", estimate: "અંદાજ સારો છે. ખર્ચ તપાસવા માટે રૂપિયામાં એક ચોક્કસ રકમ જણાવો." },
  kn: { course: "ಕೋರ್ಸ್ ಶುಲ್ಕ", deposit: "ಖಾತೆಗೆ ಬರುವುದು", estimate: "ಅಂದಾಜು ಒಳ್ಳೆಯ ಆರಂಭ. ವೆಚ್ಚ ಪರಿಶೀಲಿಸಲು ರೂಪಾಯಿಯಲ್ಲಿ ಒಂದು ನಿಖರ ಮೊತ್ತ ಹೇಳಿ." },
  ml: { course: "കോഴ്സ് ഫീസ്", deposit: "അക്കൗണ്ടിൽ വരുന്നത്", estimate: "ഏകദേശ തുക നല്ല തുടക്കമാണ്. ചെലവ് പരിശോധിക്കാൻ കൃത്യമായ ഒരു തുക രൂപയിൽ പറയൂ." },
  od: { course: "କୋର୍ସ ଫି", deposit: "ଖାତାକୁ ଆସିବ", estimate: "ଅନୁମାନ ଏକ ଭଲ ଆରମ୍ଭ। ଖର୍ଚ୍ଚ ଯାଞ୍ଚ ପାଇଁ ଟଙ୍କାରେ ଗୋଟିଏ ସଠିକ୍ ରାଶି କୁହନ୍ତୁ।" },
  pa: { course: "ਕੋਰਸ ਦੀ ਫ਼ੀਸ", deposit: "ਖਾਤੇ ਵਿੱਚ ਆਉਣਗੇ", estimate: "ਅੰਦਾਜ਼ਾ ਚੰਗੀ ਸ਼ੁਰੂਆਤ ਹੈ। ਖ਼ਰਚਾ ਜਾਂਚਣ ਲਈ ਰੁਪਇਆਂ ਵਿੱਚ ਇੱਕ ਸਹੀ ਰਕਮ ਦੱਸੋ।" },
  ta: { course: "படிப்புக் கட்டணம்", deposit: "கணக்கில் வருவது", estimate: "தோராயமாகச் சொல்வது நல்ல தொடக்கம். செலவைச் சரிபார்க்க ஒரு துல்லியமான தொகையை ரூபாயில் சொல்லுங்கள்." },
  te: { course: "కోర్సు ఫీజు", deposit: "ఖాతాలోకి వచ్చేది", estimate: "అంచనా మంచి ప్రారంభం. ఖర్చును తనిఖీ చేయడానికి రూపాయల్లో ఒక ఖచ్చితమైన మొత్తం చెప్పండి." },
};

export function soundsApproximate(text: string): boolean {
  const digitRange = /\p{Nd}\s*(?:[-–—−]|to|se|से|ते)\s*₹?\s*\p{Nd}/iu;
  const estimate = /\b(?:maybe|shayad|shaayad|around|roughly|approx(?:imately)?|lagbhag)\b|शायद|लगभग|करीब|बहुतेक|अंदाजे/iu;
  const scale = /\b(?:thousand|ha[zj]aa?r)\b|हज़?ार/iu;
  return digitRange.test(text) || (estimate.test(text) && /\p{Nd}/u.test(text)) ||
    (scale.test(text) && (estimate.test(text) || /\s(?:to|se|से|ते)\s/iu.test(text)));
}

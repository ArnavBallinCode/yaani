import { shrink } from "./shrink";
import type { SummaryLang } from "./summary-view";
import type { ErrorCode } from "./view";

// A photo may need Sarvam. Pasted text is parsed in the browser.
export async function readPage(file: File, signal?: AbortSignal): Promise<{ text: string } | { error: ErrorCode }> {
  try {
    const page = await shrink(file);
    if (page.size > 4_000_000) return { error: "bad_file" };
    const response = await fetch("/api/v1/paper", { method: "POST", body: page, signal });
    const reply = await response.json();
    if (response.ok && typeof reply.text === "string" && reply.text.trim()) return { text: reply.text };
    return { error: reply.error ?? "nothing_to_read" };
  } catch {
    return { error: "server" };
  }
}

const en = {
  open: "Is this a loan? Check its cost",
  back: "Back to the comparison",
  paper: "Paste your loan terms or add a file (optional)",
  privacy: "Hide names, account numbers and IDs first. Pasted text stays in this tab. Files go to Yaani and may go to Sarvam for reading. Yaani doesn’t keep them.",
  review: "Check the highlighted lines against the original. Fill any gaps yourself. Editing the paper resets the numbers.",
  manual: "I couldn’t find clear loan figures. Type the numbers below or ask the lender to show you where to find them.",
  fallback: "You can paste the terms or type the numbers below.",
  clear: "Clear and type the numbers myself",
  confirm: "I checked these numbers against my records, including what actually reached my bank. The paper may only show an estimate.",
};
export const paperText: Record<SummaryLang, typeof en> = {
  en,
  hi: {
    open: "क्या ये लोन है? इसका ख़र्च जानिए",
    back: "तुलना पर वापस जाएँ",
    paper: "लोन की शर्तें पेस्ट करें या फ़ाइल जोड़ें (ज़रूरी नहीं)",
    privacy: "पहले नाम, खाता नंबर और पहचान की जानकारी छिपाएँ। पेस्ट किया हुआ टेक्स्ट इसी टैब में रहता है। फ़ाइल Yaani के पास जाती है और पढ़ने के लिए Sarvam को भेजी जा सकती है। Yaani इसे रखती नहीं है।",
    review: "चिह्नित पंक्तियाँ मूल काग़ज़ से मिलाएँ। खाली जगह ख़ुद भरें। काग़ज़ का टेक्स्ट बदलने पर नंबर फिर से भरे जाएँगे।",
    manual: "लोन के नंबर साफ़ नहीं मिले। नीचे ख़ुद भरें या लोन देने वाले से पूछें कि ये कहाँ लिखे हैं।",
    fallback: "आप शर्तें पेस्ट कर सकते हैं या नीचे नंबर ख़ुद भर सकते हैं।",
    clear: "सब हटाकर नंबर ख़ुद भरें",
    confirm: "मैंने सारे नंबर अपने रिकॉर्ड से मिला लिए हैं, ख़ासकर खाते में सचमुच आई रकम। काग़ज़ पर सिर्फ़ अनुमान हो सकता है।",
  },
  mr: {
    open: "हे कर्ज आहे का? खर्च तपासा",
    back: "तुलनेवर परत जा",
    paper: "कर्जाच्या अटी पेस्ट करा किंवा फाइल जोडा (ऐच्छिक)",
    privacy: "आधी नाव, खाते क्रमांक आणि ओळख तपशील झाका. पेस्ट केलेला मजकूर याच टॅबमध्ये राहतो. फाइल Yaani कडे जाते आणि वाचण्यासाठी Sarvam कडे जाऊ शकते. Yaani ती ठेवत नाही.",
    review: "खुणा केलेल्या ओळी मूळ कागदाशी जुळवा. उरलेले आकडे स्वतः भरा. मजकूर बदलल्यावर आकडे नव्याने भरले जातील.",
    manual: "कर्जाचे आकडे स्पष्ट सापडले नाहीत. खाली स्वतः भरा किंवा ते कुठे आहेत ते कर्ज देणाऱ्याला विचारा.",
    fallback: "तुम्ही अटी पेस्ट करू शकता किंवा खाली स्वतः आकडे भरू शकता.",
    clear: "सगळं पुसून आकडे स्वतः भरा",
    confirm: "मी सर्व आकडे माझ्या नोंदींशी तपासले आहेत, खास करून खात्यात प्रत्यक्ष जमा झालेली रक्कम. कागदावर फक्त अंदाज असू शकतो.",
  },
};

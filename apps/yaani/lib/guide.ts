// The short film on the homepage that shows how Yaani works, spoken in the visitor's language.
// Sarvam Content Studio dubbed the Hindi. See dubbing/README.md for what we changed.
import type { SummaryLang } from "./summary-view";

interface GuideText {
  readonly title: string; readonly sub: string; readonly watch: string; readonly captions: string; readonly read: string; readonly voices: string;
  /** What the voice says, one line for each time in `STARTS`. */
  readonly lines: readonly string[];
}

/** Every language keeps the same times, so one set of taps fits all three. */
const STARTS = [0.3, 4.77, 9.96, 18.51, 22.9, 31.37, 36.64];
/** The second loan starts at the same caption in all three versions. */
export const GUIDE_EXAMPLE_AT = STARTS[4]!;
export const GUIDE_LENGTH = 39.8;

export const guideText: Record<SummaryLang, GuideText> = {
  en: {
    title: "See how it works in 40 seconds.", sub: "A made-up loan, explained aloud in your language.", watch: "See how it works", captions: "English",
    read: "Read what it says", voices: "These are computer voices. The Hindi was dubbed with Sarvam Content Studio.",
    lines: [
      "You borrow ₹80,000. How much reaches your bank?",
      "If you only say, “Yes, I understood”, the button stays locked.",
      "Suppose you say ₹80,000. Yaani shows you the line you missed. A fee of ₹3,600 is cut first.",
      "So only ₹76,400 reaches your bank.",
      "Then it asks again, with a loan of ₹50,000. The same fee is cut, so ₹46,400 reaches you.",
      "That's right. Now the button opens, because you know what you're agreeing to.",
      "Yaani. Understand first. Then agree.",
    ],
  },
  hi: {
    title: "40 सेकंड में देखिए कि Yaani कैसे काम करती है।", sub: "एक बनावटी लोन, आपकी भाषा में बोलकर समझाया हुआ।", watch: "देखिए, कैसे काम करती है", captions: "हिन्दी",
    read: "इसमें क्या कहा गया है, पढ़िए", voices: "ये कंप्यूटर की आवाज़ें हैं। हिंदी की डबिंग Sarvam Content Studio से हुई है।",
    lines: [
      "आपने ₹80,000 उधार लिए। आपके बैंक में कितने आते हैं?",
      "अगर तुम सिर्फ़ कहो, “हाँ, समझ गया”, तो बटन लॉक ही रहता है।",
      "मान लो तुम ₹80,000 कहते हो। Yaani तुम्हें छूटी हुई लाइन दिखाता है। पहले ₹3,600 की फ़ीस कटती है।",
      "तो सिर्फ़ ₹76,400 तुम्हारे बैंक में पहुँचते हैं।",
      "फिर ये दोबारा पूछता है। ₹50,000 के कर्ज़ पर वही फ़ीस कटकर ₹46,400 तुम तक पहुँचते हैं।",
      "सही कहा। अब बटन खुलता है, क्योंकि तुम जानते हो कि किस बात पर हाँ कह रहे हो।",
      "Yaani. पहले समझो, फिर मानो।",
    ],
  },
  mr: {
    title: "40 सेकंदांत पाहा, Yaani कसं काम करते.", sub: "एक काल्पनिक कर्ज, तुमच्या भाषेत बोलून समजावलेलं.", watch: "कसं काम करते ते पाहा", captions: "मराठी",
    read: "यात काय म्हटलं आहे ते वाचा", voices: "हे संगणकाचे आवाज आहेत. हिंदी डबिंग Sarvam Content Studio ने केलं आहे.",
    lines: [
      "तुम्ही ₹80,000 कर्ज घेतलं. तुमच्या बँकेत किती येतील?",
      "तुम्ही फक्त “हो, समजलं” म्हणालात, तर बटण बंदच राहतं.",
      "समजा तुम्ही ₹80,000 म्हणालात. Yaani तुम्हाला सुटलेली ओळ दाखवते. आधी ₹3,600 ची फी कापली जाते.",
      "म्हणून तुमच्या बँकेत फक्त ₹76,400 येतात.",
      "मग ती ₹50,000 च्या कर्जासाठी पुन्हा विचारते. तेवढीच फी कापली, तर तुम्हाला ₹46,400 मिळतात.",
      "बरोबर. आता बटण उघडतं, कारण तुम्ही कशाला हो म्हणताय ते तुम्हाला माहीत आहे.",
      "Yaani. आधी समजून घ्या, मग हो म्हणा.",
    ],
  },
};

const time = (seconds: number) => `00:00:${seconds.toFixed(3).padStart(6, "0")}`;

/** The same lines as WebVTT captions. */
export function captions(lang: SummaryLang): string {
  const cues = guideText[lang].lines.map((line, i) => `${time(STARTS[i]!)} --> ${time(STARTS[i + 1] ?? GUIDE_LENGTH)}\n${line}\n`);
  return `WEBVTT\n\n${cues.join("\n")}`;
}

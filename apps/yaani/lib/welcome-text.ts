import type { SummaryLang } from "./summary-view";

export type Place = "home" | "portal";
export interface WelcomeText { readonly choose: string; readonly hello: string; readonly about: Readonly<Record<Place, string>>; readonly change: string; readonly start: string }

export const welcomeText: Record<SummaryLang, WelcomeText> = {
  hi: {
    choose: "अपनी भाषा चुनिए", hello: "Yaani में आपका स्वागत है!",
    about: { home: "मैं पैसे वाली शर्तें आसान शब्दों में समझाती हूँ, ताकि आप समझकर ही हाँ कहें।", portal: "अपनी शर्तें जोड़िए। मैं आपके ग्राहकों को उन्हें समझने में मदद करूँगी।" },
    change: "भाषा कभी भी ऊपर से बदल सकते हैं।", start: "शुरू करें",
  },
  mr: {
    choose: "तुमची भाषा निवडा", hello: "Yaani मध्ये तुमचं स्वागत आहे!",
    about: { home: "मी पैशांच्या अटी सोप्या शब्दांत समजावते, म्हणजे तुम्ही समजून घेऊनच हो म्हणाल.", portal: "तुमच्या अटी जोडा. त्या समजून घ्यायला मी तुमच्या ग्राहकांना मदत करेन." },
    change: "भाषा कधीही वरून बदलता येईल.", start: "सुरू करा",
  },
  en: {
    choose: "Choose your language", hello: "Welcome to Yaani!",
    about: { home: "I explain the terms that cost you money in simple words, so you understand before you agree.", portal: "Add your terms, and I'll help your customers understand them." },
    change: "You can change the language at the top at any time.", start: "Let's start",
  },
};

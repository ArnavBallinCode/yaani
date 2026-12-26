// What the "Ask in your language" box can help with. We wrote every answer ourselves. A model only picks which one fits a
// question, so it can never make up a rule, a phone number or an amount.
import type { ReadLang } from "./summary-view";

export const TOPICS = [
  "paper", "cost", "promise", "cancel", "scam", "person",
  "offers", "practice", "hurry", "fee", "emi", "interest", "late", "guarantor", "autopay", "threat", "yaani",
] as const;
export type Topic = (typeof TOPICS)[number];

/** Shown as pictures to tap, and these work even when Sarvam doesn't. The rest are found by asking. */
export const PICTURES = ["paper", "cost", "promise", "cancel", "scam", "person"] as const satisfies readonly Topic[];
export type Picture = (typeof PICTURES)[number];

/** The page that does the work. */
export const PAGE: Readonly<Partial<Record<Topic, `/${string}`>>> = {
  paper: "/read", cost: "/loan", promise: "/compare", cancel: "/cancel",
  offers: "/offers", practice: "/practice", hurry: "/read", late: "/read", guarantor: "/read",
};

/**
 * Who to call. 1930: the national helpline for money lost to online fraud. 14448: RBI's contact centre. 1915: the National
 * Consumer Helpline. 112: emergencies. 14416: Tele-MANAS, the free mental health line.
 */
export const CALL: Readonly<Partial<Record<Topic, readonly string[]>>> = { scam: ["1930"], person: ["14448", "1915"], threat: ["112", "14416"] };

export interface HelpText {
  readonly title: string;
  readonly speak: string; readonly speakSub: string; readonly listening: string; readonly thinking: string;
  readonly tap: string; readonly type: string; readonly ask: string;
  readonly asked: string; readonly again: string; readonly show: string;
  /** `{n}` is the number. */
  readonly call: string;
  readonly unknown: string; readonly unheard: string; readonly noMic: string; readonly down: string;
  readonly note: string;
  /** Said before opening a page that isn't in this language yet. */
  readonly pages?: string;
  /** Only for a language that Sarvam has no voice for. */
  readonly noVoice?: string;
  readonly topics: Readonly<Record<Topic, readonly [question: string, answer: string]>>;
}

/** What the server found for a question. `topic` is null where we have no answer for it. */
export interface HelpReply {
  /** What was heard, or what was typed. */
  readonly question: string;
  readonly topic: Topic | null;
  readonly lang: ReadLang;
}

/** The tab at the top of every page. It comes with the page, so it is kept apart from the box's own words. */
export const HELP_TAB: Readonly<Record<ReadLang, string>> = {
  en: "Ask in your language", hi: "अपनी भाषा में पूछिए", mr: "तुमच्या भाषेत विचारा",
  bn: "নিজের ভাষায় জিজ্ঞাসা করুন", gu: "તમારી ભાષામાં પૂછો", kn: "ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಕೇಳಿ", ml: "നിങ്ങളുടെ ഭാഷയിൽ ചോദിക്കൂ",
  od: "ନିଜ ଭାଷାରେ ପଚାରନ୍ତୁ", pa: "ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਪੁੱਛੋ", ta: "உங்கள் மொழியில் கேளுங்கள்", te: "మీ భాషలో అడగండి",
  as: "নিজৰ ভাষাত সোধক", mai: "अपन भाषामे पूछू", ur: "اپنی زبان میں پوچھیے",
};

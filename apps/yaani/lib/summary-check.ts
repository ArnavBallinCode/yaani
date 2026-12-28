import type { SummaryLang } from "./summary-view";

// A self-check needs only text. It cannot request speech or issue a pass.
export interface CheckPoint {
  readonly quote: string;
  readonly lines: Readonly<Record<SummaryLang, { readonly text: string } | null>>;
}

interface Scenario {
  topic: RegExp;
  // Cancellation rules can also determine whether a plan renews.
  related?: RegExp;
  situations: Record<SummaryLang, readonly [string, string]>;
}

const renewal = /\b(?:renew\w*|rolls? over|auto[- ]extend\w*)\b|रिन्यू|नूतनीकरण|नवीनीकरण/iu;

const cancellation = /\b(?:cancel\w*|terminat\w*|leav\w* early|early exit|opt[- ]out|unsubscribe\w*)\b|रद्द|कैंसल|कॅन्सल/iu;

// Ask which term to consult. A keyword cannot establish whether a refund is due,
// how much a charge costs, or whether a condition applies to this person.
const scenarios: Scenario[] = [
  {
    topic: /\b(?:refund\w*|money back|reimburs\w*|return\w* (?:your |the )?(?:money|payment|amount))\b|रिफंड|पैसे (?:वापस|परत)/iu,
    situations: {
      en: ["You paid yesterday and want your money back.", "A friend wants to know if they can get back what they paid before they sign up."],
      hi: ["आपने कल पैसे दिए थे और अब पैसे वापस चाहते हैं।", "आपके दोस्त जुड़ने से पहले जानना चाहते हैं कि दिए हुए पैसे वापस मिल सकते हैं या नहीं।"],
      mr: ["तुम्ही काल पैसे भरले आणि आता तुम्हाला ते परत हवे आहेत.", "तुमच्या मित्राला नोंदणी करण्याआधी भरलेले पैसे परत मिळतील का हे जाणून घ्यायचं आहे."],
    },
  },
  {
    related: cancellation,
    topic: renewal,
    situations: {
      en: ["Your plan ends tomorrow. Will it continue on its own?", "You will be away when your subscription expires. Could a new term start without a tap?"],
      hi: ["आपका प्लान कल ख़त्म होता है। क्या वो अपने आप आगे चलेगा?", "जब आपका सब्सक्रिप्शन ख़त्म होगा तब आप बाहर होंगे। क्या बिना कुछ किए अगली अवधि शुरू हो सकती है?"],
      mr: ["तुमचा प्लॅन उद्या संपतो. तो आपोआप पुढे चालू राहील का?", "तुमचं सबस्क्रिप्शन संपेल तेव्हा तुम्ही बाहेर असाल. तुम्ही काहीही न करता पुढचा कालावधी सुरू होऊ शकतो का?"],
    },
  },
  {
    topic: /\b(?:late (?:fees?|charges?|payments?|penalt\w*)|(?:pay\w*|paid) late|overdue|miss\w* (?:a |an |the )?(?:payment|instal+ment|emi)s?|after (?:the |its )?due date)\b|देरी से भुगतान|उशिरा भर|लेट फ़?ीस/iu,
    situations: {
      en: ["Your salary arrives after the payment deadline. What if you pay late?", "Your bank transfer failed and the due date has passed. What could that cost you?"],
      hi: ["आपकी तनख़्वाह आख़िरी तारीख़ के बाद आएगी। देर से पैसे देने पर क्या होगा?", "बैंक से पैसे नहीं गए और आख़िरी तारीख़ निकल गई। इसका क्या ख़र्च हो सकता है?"],
      mr: ["तुमचा पगार शेवटच्या तारखेनंतर येतो. उशिरा पैसे भरले तर काय होईल?", "बँकेतून पैसे गेले नाहीत आणि शेवटची तारीख उलटली. यासाठी काय खर्च येऊ शकतो?"],
    },
  },
  {
    topic: /\b(?:personal (?:data|information|details)|your (?:data|information|details)|privacy)\b|निजी जानकारी|वैयक्तिक माहिती|आपका डेटा|तुमचा डेटा/iu,
    situations: {
      en: ["You are filling out a form. What might happen to your personal details?", "A friend worries about who can use their information after signing up."],
      hi: ["आप फ़ॉर्म भर रहे हैं। आपकी निजी जानकारी का क्या हो सकता है?", "आपके दोस्त जानना चाहते हैं कि जुड़ने के बाद उनकी जानकारी कौन इस्तेमाल कर सकता है।"],
      mr: ["तुम्ही फॉर्म भरत आहात. तुमच्या वैयक्तिक माहितीचं काय होऊ शकतं?", "नोंदणी केल्यानंतर आपली माहिती कोण वापरू शकतं हे तुमच्या मित्राला जाणून घ्यायचं आहे."],
    },
  },
  {
    related: renewal,
    topic: cancellation,
    situations: {
      en: ["You are moving away and want to end the service.", "You found another provider. What should you check before ending your current plan?"],
      hi: ["आप दूसरे शहर जा रहे हैं और सेवा बंद करना चाहते हैं।", "आपको दूसरी कंपनी मिल गई है। मौजूदा प्लान बंद करने से पहले क्या देखेंगे?"],
      mr: ["तुम्ही दुसऱ्या शहरात जाणार आहात आणि सेवा बंद करायची आहे.", "तुम्हाला दुसरी कंपनी सापडली. सध्याचा प्लॅन बंद करण्याआधी काय पाहाल?"],
    },
  },
  {
    topic: /\b(?:joining|sign[- ]?up|enrol+ment|registration|activation) (?:cost|fee|charge)s?\b|जॉइनिंग फ़?ी|नोंदणी शुल्क|पंजीकरण शुल्क/iu,
    situations: {
      en: ["You are budgeting for the cost of signing up.", "Your friend wants to join too. Might there be a fee to get started?"],
      hi: ["आप हिसाब लगा रहे हैं कि जुड़ने में कितना ख़र्च आएगा।", "आपके दोस्त भी जुड़ना चाहते हैं। क्या शुरुआत में कोई फ़ीस लग सकती है?"],
      mr: ["नोंदणीसाठी किती खर्च येईल याचा तुम्ही हिशेब करत आहात.", "तुमच्या मित्रालाही नोंदणी करायची आहे. सुरुवातीला फी लागू शकते का?"],
    },
  },
  {
    topic: /\b(?:monthly (?:fee|charge|cost|payment|instal+ment)s?|(?:per|every|each|a) month|emi[s]?)\b|हर महीने|दर महिन|मासिक शुल्क/iu,
    situations: {
      en: ["You are planning how much to set aside each month.", "Your pay date is changing. Which payment should you budget for every month?"],
      hi: ["आप सोच रहे हैं कि हर महीने कितने पैसे अलग रखें।", "आपकी तनख़्वाह की तारीख़ बदल रही है। हर महीने किस भुगतान के लिए पैसे रखेंगे?"],
      mr: ["दर महिन्याला किती पैसे बाजूला ठेवायचे याचा तुम्ही विचार करत आहात.", "तुमच्या पगाराची तारीख बदलतेय. दर महिन्याला कोणत्या खर्चासाठी पैसे ठेवणार?"],
    },
  },
];

interface Choice {
  quote: string;
  text: string;
}

export interface SummaryCheck {
  situations: readonly [string, string];
  target: Choice;
  other: Choice;
}

const normal = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");

/** Only use a topic explicitly named in both the source and its checked explanation.
 * Reject overlapping evidence, including a second clause covering the same topic. */
export function summaryCheck(points: readonly CheckPoint[], lang: SummaryLang): SummaryCheck | null {
  const choices = points.flatMap(({ quote, lines }) => {
    const line = lines[lang];
    const english = lines.en;
    if (!line || !english) return [];
    const topics = scenarios.filter(({ topic, related }) =>
      [quote, english.text, line.text].some((text) => topic.test(text) || related?.test(text)));
    const supported = topics.filter(({ topic }) => topic.test(quote) && topic.test(english.text));
    return [{ quote, text: line.text, topics, supported }];
  });

  for (const target of choices) {
    for (const scenario of target.supported) {
      // Another visible point could also answer the question, even if it
      // would be omitted from the choices or lacks a safe template itself.
      if (choices.some((candidate) => candidate !== target && candidate.topics.includes(scenario))) continue;
      const other = choices.find((candidate) =>
        candidate.supported.length > 0 &&
        !candidate.topics.some((topic) => target.topics.includes(topic)) &&
        normal(candidate.quote) !== normal(target.quote) && normal(candidate.text) !== normal(target.text));
      if (other) return { situations: scenario.situations[lang], target, other };
    }
  }
  return null;
}

export function gradeChoice(answer: string, correct: 1 | 2) {
  if (answer.length > 1000) return "unclear";
  const choice = answer.trim().replace("१", "1").replace("२", "2");
  if (choice !== "1" && choice !== "2") return "unclear";
  return Number(choice) === correct ? "correct" : "wrong";
}

// The words for a policy's bonus. The figures come from policy-bonus.ts. Safe for the browser.
// The Hindi and Marathi are drafts until fluent speakers check them.
import type { SummaryLang } from "./summary-view";

const en = {
  title: "The bonus",
  can: "This policy can also add a bonus, on top of the fixed money.",
  unknown: "The paper doesn't say how much it will be.",
  rule: (base: string, years: number) => `It is a percentage of ${base}, added every year for ${years} years.`,
  askRate: "Tell me the yearly bonus rate the company gives, and I'll add it up.",
  inWriting: "Ask the company for the bonus amount in writing.",
  adds: (rate: number, years: number, bonus: string) => `If the bonus is ${rate}% every year for ${years} years, it comes to about ${bonus}.`,
  inAll: (total: string, fixed: string) => `Then about ${total} comes back in all. Only ${fixed} of that is fixed.`,
  grows: (rate: number) => `If the bonus comes at the end, your money grows by about ${rate}% a year.`,
  unsure: "The paper says the bonus rate is not guaranteed.",
  isItSure: "Ask the company if this rate is guaranteed.",
  /** The box for somebody who would rather type the rate than say it, and what it then asks. */
  label: "Yearly bonus rate (%)",
  go: "Add the bonus",
  ask: (rate: string) => `If the bonus is ${rate}% a year, how much do I get in all?`,
};
export type BonusWords = typeof en;

const hi: BonusWords = {
  title: "बोनस",
  can: "इस पॉलिसी में तय पैसे के ऊपर बोनस भी मिल सकता है।",
  unknown: "बोनस कितना होगा, ये काग़ज़ में नहीं लिखा है।",
  rule: (base, years) => `ये ${base} का कुछ प्रतिशत होता है, और ${years} साल तक हर साल जुड़ता है।`,
  askRate: "कंपनी हर साल कितने प्रतिशत बोनस देती है, ये बताइए, तो मैं जोड़कर बता दूँगी।",
  inWriting: "कंपनी से बोनस की रक़म लिखकर माँग लीजिए।",
  adds: (rate, years, bonus) => `अगर ${years} साल तक हर साल ${rate}% बोनस मिले, तो बोनस लगभग ${bonus} होगा।`,
  inAll: (total, fixed) => `तब कुल मिलाकर लगभग ${total} वापस मिलेंगे। इसमें से सिर्फ़ ${fixed} तय हैं।`,
  grows: (rate) => `बोनस आख़िर में मिले, तो आपका पैसा साल में लगभग ${rate}% बढ़ेगा।`,
  unsure: "काग़ज़ में लिखा है कि बोनस की दर पक्की नहीं है।",
  isItSure: "कंपनी से पूछिए कि ये दर पक्की है या नहीं।",
  label: "हर साल का बोनस (%)",
  go: "बोनस जोड़िए",
  ask: (rate) => `हर साल ${rate}% बोनस मिले, तो कुल कितना मिलेगा?`,
};

const mr: BonusWords = {
  title: "बोनस",
  can: "या पॉलिसीत ठरलेल्या पैशांशिवाय बोनसही मिळू शकतो.",
  unknown: "बोनस किती असेल, हे कागदात लिहिलेलं नाही.",
  rule: (base, years) => `तो ${base} च्या काही टक्के असतो, आणि ${years} वर्षं दरवर्षी जमा होतो.`,
  askRate: "कंपनी दरवर्षी किती टक्के बोनस देते ते सांगा, म्हणजे मी हिशोब करून सांगेन.",
  inWriting: "कंपनीकडून बोनसची रक्कम लिहून घ्या.",
  adds: (rate, years, bonus) => `${years} वर्षं दरवर्षी ${rate}% बोनस मिळाला, तर बोनस साधारण ${bonus} होईल.`,
  inAll: (total, fixed) => `मग एकूण साधारण ${total} परत मिळतील. त्यातले फक्त ${fixed} ठरलेले आहेत.`,
  grows: (rate) => `बोनस शेवटी मिळाला, तर तुमचे पैसे वर्षाला साधारण ${rate}% वाढतील.`,
  unsure: "बोनसचा दर पक्का नाही, असं कागदात लिहिलं आहे.",
  isItSure: "हा दर पक्का आहे का, ते कंपनीला विचारा.",
  label: "दरवर्षीचा बोनस (%)",
  go: "बोनस जोडा",
  ask: (rate) => `दरवर्षी ${rate}% बोनस मिळाला, तर एकूण किती मिळेल?`,
};

export const bonusText: Readonly<Record<SummaryLang, BonusWords>> = { en, hi, mr };

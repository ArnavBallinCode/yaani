// What Yaani says to somebody who has stopped paying for a policy. Our own words, around figures that code worked out from the paper.
import type { SummaryLang } from "./summary-view";

export interface StoppedText {
  readonly title: string;
  readonly restartTitle: string;
  readonly howMany: string;
  /** What to tap when the number of payments isn't clear. Each is sent like a typed answer. */
  readonly choices: (least: number) => readonly [string, string];
  readonly paid: (years: number, total: string) => string;
  readonly paidFewer: (least: number) => string;
  readonly nothing: (least: number) => string;
  readonly coverStopped: string;
  readonly count: string;
  readonly enough: (least: number) => string;
  readonly smallerYearly: (each: string, years: number, total: string, full: string) => string;
  readonly smallerOnce: (total: string, full: string) => string;
  readonly someValue: string;
  readonly exact: string;
  readonly noBonus: string;
  readonly askCompany: string;
  readonly noRule: string;
  readonly restart: (years: number) => string;
  readonly over: (year: number) => string;
  readonly until: (year: number) => string;
  readonly cost: (each: string, fee: string | null) => string;
  readonly beforePaying: string;
}

const en: StoppedText = {
  title: "If payments stopped",
  restartTitle: "Starting it again",
  howMany: "How many yearly payments did you make before you stopped? Count the receipts.",
  choices: (least) => [`We paid fewer than ${least} times, then stopped`, `We paid ${least} times or more, then stopped`],
  paid: (years, total) => `You said ${years} yearly ${years === 1 ? "payment" : "payments"}, ${total} in all.`,
  paidFewer: (least) => `You said fewer than ${least} yearly payments.`,
  nothing: (least) => `The paper asks for ${least}, so by this paper nothing comes back.`,
  coverStopped: "The life cover has stopped too.",
  count: "Count your receipts, because one more payment can change this.",
  enough: (least) => `The paper asks for ${least}, so the policy still has some value, but it is smaller now.`,
  smallerYearly: (each, years, total, full) => `By the paper's rule you get about ${each} a year for ${years} years, ${total} in all, instead of ${full} a year.`,
  smallerOnce: (total, full) => `By the paper's rule you get about ${total} at the end, instead of ${full}.`,
  someValue: "I can't work out the amount from this paper.",
  exact: "Tell me the exact number of payments, and I'll work out what I can.",
  noBonus: "No new bonus is added.",
  askCompany: "Ask the company for the exact amount in writing.",
  noRule: "The usual sums only hold if every payment is made. I couldn't find what this paper gives after payments stop. Ask the company in writing how many payments they have, and what you get now.",
  restart: (years) => `You had to ask within ${years} ${years === 1 ? "year" : "years"} of the first missed payment.`,
  over: (year) => `That was up to ${year}, so by this paper the time is over.`,
  until: (year) => `That is some time in ${year}, so ask soon.`,
  cost: (each, fee) => `It costs every missed payment of ${each}, with interest${fee ? `, and ${fee}` : ""}.`,
  beforePaying: "Ask the company if they still allow it, and the full cost in writing, before you pay anything.",
};
const hi: StoppedText = {
  title: "पैसे भरना बंद हुआ तो",
  restartTitle: "फिर से चालू करना",
  howMany: "बंद करने से पहले आपने कितनी बार सालाना पैसे भरे थे? रसीदें गिनकर बताइए।",
  choices: (least) => [`हमने ${least} से कम बार भरे, फिर बंद कर दिया`, `हमने ${least} या ज़्यादा बार भरे, फिर बंद कर दिया`],
  paid: (years, total) => `आपने बताया कि ${years} बार सालाना पैसे भरे, कुल ${total}।`,
  paidFewer: (least) => `आपने बताया कि ${least} से कम बार पैसे भरे।`,
  nothing: (least) => `इस काग़ज़ में कम से कम ${least} बार भरना ज़रूरी है। इसलिए इसके हिसाब से कुछ वापस नहीं मिलेगा।`,
  coverStopped: "जीवन बीमा भी बंद हो चुका है।",
  count: "रसीदें ज़रूर गिनिए, क्योंकि एक और भुगतान से यह बदल सकता है।",
  enough: (least) => `इस काग़ज़ में कम से कम ${least} बार भरना ज़रूरी है। इसलिए पॉलिसी की कुछ क़ीमत बची है, पर अब वह छोटी हो गई है।`,
  smallerYearly: (each, years, total, full) => `काग़ज़ के नियम से हर साल क़रीब ${each} मिलेंगे, ${years} साल तक, कुल ${total}। पूरे भरने पर हर साल ${full} मिलते।`,
  smallerOnce: (total, full) => `काग़ज़ के नियम से आख़िर में क़रीब ${total} मिलेंगे। पूरे भरने पर ${full} मिलते।`,
  someValue: "कितनी रकम मिलेगी, यह इस काग़ज़ से नहीं निकल पाया।",
  exact: "ठीक कितनी बार पैसे भरे, यह बताइए, तो मैं हिसाब लगाने की कोशिश करूँगी।",
  noBonus: "नया बोनस नहीं जुड़ेगा।",
  askCompany: "सही रकम बीमा कंपनी से लिखकर माँगिए।",
  noRule: "आम हिसाब तभी सही है, जब सारे पैसे भरे जाएँ। पैसे भरना बंद होने पर क्या मिलेगा, यह मुझे इस काग़ज़ में नहीं मिला। कंपनी से लिखकर पूछिए कि उनके पास कितने भुगतान हैं और अब क्या मिलेगा।",
  restart: (years) => `पहली बार पैसे न भरने के ${years} साल के अंदर अर्ज़ी देनी थी।`,
  over: (year) => `यह समय ${year} तक था। यानी इस काग़ज़ के हिसाब से समय निकल चुका है।`,
  until: (year) => `यह समय ${year} में ख़त्म होता है, इसलिए जल्दी पूछिए।`,
  cost: (each, fee) => `इसके लिए ${each} का हर छूटा हुआ भुगतान, ब्याज के साथ भरना होगा${fee ? `, और ${fee} अलग से` : ""}।`,
  beforePaying: "कुछ भी भरने से पहले कंपनी से पूछिए कि अब भी चालू हो सकती है या नहीं, और पूरा ख़र्च लिखकर माँगिए।",
};
const mr: StoppedText = {
  title: "पैसे भरणं थांबलं तर",
  restartTitle: "पुन्हा सुरू करणं",
  howMany: "थांबवण्याआधी तुम्ही किती वेळा वार्षिक पैसे भरले होते? पावत्या मोजून सांगा.",
  choices: (least) => [`आम्ही ${least} पेक्षा कमी वेळा भरले, नंतर बंद केलं`, `आम्ही ${least} किंवा जास्त वेळा भरले, नंतर बंद केलं`],
  paid: (years, total) => `तुम्ही सांगितलं की ${years} वेळा वार्षिक पैसे भरले, एकूण ${total}.`,
  paidFewer: (least) => `तुम्ही सांगितलं की ${least} पेक्षा कमी वेळा पैसे भरले.`,
  nothing: (least) => `या कागदानुसार किमान ${least} वेळा भरणं गरजेचं आहे. त्यामुळे यानुसार काहीही परत मिळणार नाही.`,
  coverStopped: "जीवन विमाही बंद झाला आहे.",
  count: "पावत्या नक्की मोजा, कारण आणखी एका हप्त्याने हे बदलू शकतं.",
  enough: (least) => `या कागदानुसार किमान ${least} वेळा भरणं गरजेचं आहे. त्यामुळे पॉलिसीला काही किंमत उरली आहे, पण ती आता लहान झाली आहे.`,
  smallerYearly: (each, years, total, full) => `कागदातल्या नियमानुसार दरवर्षी सुमारे ${each} मिळतील, ${years} वर्षं, एकूण ${total}. सगळे भरले असते तर दरवर्षी ${full} मिळाले असते.`,
  smallerOnce: (total, full) => `कागदातल्या नियमानुसार शेवटी सुमारे ${total} मिळतील. सगळे भरले असते तर ${full} मिळाले असते.`,
  someValue: "किती रक्कम मिळेल हे या कागदावरून काढता आलं नाही.",
  exact: "नेमके किती वेळा पैसे भरले ते सांगा, म्हणजे मी हिशोब करायचा प्रयत्न करेन.",
  noBonus: "नवीन बोनस मिळणार नाही.",
  askCompany: "नेमकी रक्कम विमा कंपनीकडून लेखी मागा.",
  noRule: "नेहमीचा हिशोब सगळे पैसे भरले तरच बरोबर आहे. पैसे भरणं थांबल्यावर काय मिळतं हे मला या कागदात सापडलं नाही. कंपनीकडे किती हप्ते जमा आहेत आणि आता काय मिळेल हे लेखी विचारा.",
  restart: (years) => `पहिला हप्ता चुकल्यापासून ${years} वर्षांच्या आत अर्ज करायचा होता.`,
  over: (year) => `ही मुदत ${year} पर्यंत होती. म्हणजे या कागदानुसार मुदत संपली आहे.`,
  until: (year) => `ही मुदत ${year} मध्ये संपते, म्हणून लवकर विचारा.`,
  cost: (each, fee) => `त्यासाठी ${each} चा प्रत्येक चुकलेला हप्ता व्याजासह भरावा लागेल${fee ? `, आणि वर ${fee}` : ""}.`,
  beforePaying: "काहीही भरण्याआधी कंपनीला विचारा की अजून सुरू करता येते का, आणि पूर्ण खर्च लेखी मागा.",
};
export const stoppedText: Readonly<Record<SummaryLang, StoppedText>> = { en, hi, mr };

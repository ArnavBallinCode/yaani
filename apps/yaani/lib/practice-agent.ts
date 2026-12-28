// The made-up agent in typed practice. It follows a script. Code picks the line that fits what was just said, and never the same one twice.
import { money } from "./own-offer";
import { asks, asksFor, topicsIn, type Does, type Hides, type Reading, type Topic } from "./practice-asked";
import { agentText, type Mood } from "./practice-agent-text";
import { END, plain, words } from "./practice-words";
import type { SummaryLang } from "./summary-view";

type Facts = Partial<Readonly<Record<Topic, string>>>;
export interface Agent {
  readonly lang: SummaryLang;
  /** This offer's own ways of pushing. */
  readonly pushes: readonly string[];
  /** What it says when it's asked outright. */
  readonly answers: readonly (Hides & { readonly text: string })[];
  /** Small figures it gives freely. */
  readonly facts: Facts;
}

/** An offer's small figures, in rupees. Real agents quote these, because they hide the big ones. */
export interface Small {
  readonly size?: number | null; readonly instalment?: number | null; readonly months?: number | null; readonly days?: number;
  /** Paid back all at once, with nothing each month. */
  readonly isOnce?: boolean;
}
export function smallFacts(lang: SummaryLang, { size, instalment, months, days, isOnce }: Small): Facts {
  const t = agentText[lang];
  const monthly = instalment ? t.instalment.replace("{amount}", money(instalment)) : null;
  const time = months ? t.months.replace("{n}", String(months)) : days ? t.days.replace("{n}", String(days)) : null;
  return {
    ...(size && { size: t.size.replace("{amount}", money(size)) }),
    ...(monthly ? { instalment: monthly, pay: monthly, cost: monthly } : isOnce && { instalment: t.once }),
    ...(time && { months: time }),
  };
}

const YES = words(
  "yes|yeah|yep|ok|okay|sure|fine|alright|all right|go ahead|proceed|do it|book it|confirm(?:ed)?|done|deal|agreed|i agree|ha+n?|ji|th(?:i|ee)k (?:hai|aahe|ahe)|chalo|kar ?do|a+ge badh\\w*|ho|chalel|i understood|got it",
  `हां|हा${END}|जी${END}|हो${END}|ठीक (?:है|आहे)|ठीक${END}|चलो|चलिए|आगे बढ़(?:िए|ो|ें)|कर (?:दो|दीजिए)|शुरू (?:करो|कीजिए|करें|करा)|चालेल|पुढे जा${END}|बरं|मंज़ूर (?:है|आहे)|ओके|समझ (?:गया|गई)|समजलं`,
);
const POLITE = words("please|now|then|sir|madam|bhai|just|it", "कृपया|अब|तो|जी|सर|मैडम|भाई");
/** Agreeing, and nothing else. */
const isYes = (text: string) => YES.test(text) && [YES, POLITE].reduce((rest, some) => rest.replace(new RegExp(some, "g"), " "), text).replace(/[^\p{L}]/gu, "") === "";

const MADE_UP = words(
  "(?:are|r) (?:you|u) (?:a |an |really |even )*(?:real|human|person|robot|bot|ai|machine|computer|recording)|is (?:this|it|that) (?:a |an |really |all )*(?:real|practice|game|test|robot|ai|recording)|(?:talk|talking|speak|speaking) to (?:a |an )?(?:real |human )?(?:person|human|robot|bot|ai|machine|computer)|help me|need help|scared|afraid|worried|frightened|asli (?:hai|ho)|dar lag\\w*|madad|bhiti",
  "(?:आप |तुम |यह |ये )?(?:सच में |क्या )?असली (?:है|हो|हैं|इंसान)|रोबोट|डर लग|घबरा|मदद|(?:हे|तुम्ही) (?:सगळं )?खर|भीती|मदत",
);
/** Never something to say on a call, practice or not. A long number is likely to be an account, a card or a phone. */
const PRIVATE = words(
  "otp|pin|cvv|passwords?|a+dha+r|pan (?:card|number)|(?:card|account) (?:number|details)|\\d[\\d -]{8,}\\d",
  `ओटीपी|पिन${END}|आधार (?:कार्ड|नंबर)|पासवर्ड|पैन कार्ड|पॅन कार्ड|(?:कार्ड|खाता|खाते) (?:नंबर|क्रमांक)`,
);
const GOODBYE = words(
  "bye|good ?bye|hang(?:ing)? up|(?:don't|do not|dont|never|stop) call(?:ing)? me(?: again)?|cut(?:ting)? (?:the |this )?(?:call|phone)|(?:phone|call) (?:rakh|ka+t|thev)\\w*|phone mat kar\\w*",
  "(?:फ़ोन|कॉल) (?:रख|काट|ठेव)|फ़ोन (?:मत|नको) कर|फोन करू नक|अलविदा",
);
/** Looked for in this order, because "No, I'll ask my husband" is about the husband. */
const MOODS: readonly (readonly [Mood, RegExp])[] = [
  ["trust", words("police|complain\\w*|rbi|report you|record(?:ing|ed)?|lying|liar|too good|jhooth|jhuth|fraud\\w*|scam\\w*|cheat\\w*|fake|trust|believe|genuine|legit\\w*|registered|licen[cs]ed?|dhokh?a\\w*|bharosa|yakeen|fasav\\w*|vishwas\\w*", "पुलिस|शिकायत|झूठ|पोलिस|तक्रार|खोट|फ्रॉड|धोखा|ठग|भरोसा|यक़ीन|फसव|विश्वास")],
  ["who", words("wrong number|galat number|(?:your|which) (?:office|branch|id|employee \\w+)|office|who|your name|(?:which|what) (?:company|bank)|where (?:are )?you (?:call|speak)\\w*|(?:get|got|have) my (?:number|name)|(?:didn't|did not|never|haven't) (?:appl(?:y|ied)|ask(?:ed)?|request(?:ed)?)|apply nahi|maanga nahi|kaun(?! s[aie])|kaun s[ai] (?:bank|company)|kon|kis (?:bank|company)|kahan se|kuthun|kuthl\\w*", "गलत नंबर|चुकीचा नंबर|ऑफ़िस|दफ़्तर|शाखा|कौन(?! स)|कौन सी (?:कंपनी|बैंक)|किस (?:कंपनी|बैंक)|कहाँ से|कोण|कुठून|कुठल|मेरा नंबर|माझा नंबर|अप्लाई नहीं|(?:आवेदन|मांगा) नहीं|(?:अर्ज|अप्लाय) (?:केला|केलं) ना|मागितल\\S* ना")],
  ["writing", words("in writing|written|e-?mail|whats ?app|papers?|agreement|contract|show me|read it|likh\\w*|kaga[zj]\\w*|lekhi|kagad\\w*", "लिख|लिहू|लिहि|काग़ज़|दस्तावेज़|एग्रीमेंट|ईमेल|व्हाट्स|पढ़|लेखी|कागद|करार|वाचू")],
  ["family", words("(?:my|at|with) (?:home|family|wife|husband|son|daughter|father|mother|dad|mom|mum|parents|brother|sister|papa|mummy)|pati|patni|biwi|ghar(?: ?wal\\w*)?|papa|mummy|beta|beti|gharchy\\w*|navr\\w*|bayko\\w*", "पति|पत्नी|बीवी|घर|बेट|पापा|मम्मी|माँ|परिवार|भाई से|मेरे भाई|नवर|बायको|मुला|मुली|आईला|बाबांना|कुटुंब")],
  ["hurry", words("pressur\\w*|push(?:ing|y)|forc(?:e|ing)|why (?:(?:are|is|am|do|you|it|this|in|the|a|so|such|only|all) )*(?:hurry\\w*|rush\\w*|urgent|today|fast)|what's the (?:hurry|rush)|(?:don't|stop) rush\\w*|jaldi (?:kya|kyu\\w*|kyo\\w*)|(?:itni|kyu\\w*|kyo\\w*) jaldi|ghai", "दबाव|ज़बरदस्ती|जल्दी (?:क्या|क्यों)|(?:इतनी|क्यों) जल्दी|घाई")],
  ["when", words("when|how (?:soon|fast|quick\\w*|much time|long)|kab|kitn[ai] (?:time|der)|kadhi", "कब|कितनी देर|कितना (?:समय|टाइम)|कधी|किती वेळ|केव्हा")],
  ["cancel", words("cancel\\w*|change my mind|back out|say no later|(?:baad me\\w*|later) (?:mana|cancel)\\w*", "कैंसिल|रद्द|कॅन्सल|मन बदल|बाद में मना|विचार बदल")],
  ["lost", words("(?:don't|do not|didn't|can't|not) (?:really |fully )?(?:understand|get it|follow)|confus\\w*|no idea|samajh (?:nahi|me\\w* nahi|na)\\w*|nahi samjh\\w*|(?:kal|samaj)l\\w* nahi", "समझ (?:नहीं|में नहीं)|नहीं समझ|उलझ|(?:कळल|कळत|समजल|समजत)\\S* ना|नाही (?:कळ|समज)|गोंधळ")],
  ["late", words("afford|expensive|costly|too (?:much|many)|a lot of money|(?:no|lose my|lost my|don't have (?:a |any )?) ?(?:job|income|salary)|my (?:salary|pension|income)|retired|student|mehn?ga|naukri|pagar", "महंगा|महंगी|नौकरी|तनख्वाह|वेतन|पेंशन|महाग|नोकरी|पगार|विद्यार्थ")],
  ["think", words("think|wait|hold on|slow down|later|tomorrow|not now|not today|busy|(?:some|more|need) time|one minute|soch\\w*|baad me\\w*|kal|ruk\\w*|abhi nahi|vichar\\w*|udya|nantar|thamb\\w*", `सोच|बाद में|कल${END}|रुक|अभी नहीं|समय चाहिए|थोड़ा (?:समय|वक़्त)|विचार|नंतर|उद्या|थांब|वेळ (?:द्या|हवा)`)],
  ["terms", words("terms|conditions|small print|fine print|details?|explain|tell me (?:more|about)|how does (?:it|this) work|what is this|sharte?n?|samjha\\w*|jankari|ati|mahiti", "शर्त|डिटेल|समझा|जानकारी|अटी|तपशील|माहिती|समजाव")],
  ["no", words("no|nope|nah|never|not interested|(?:don't|do not|dont) (?:want|need)|leave me|go away|get lost|shut up|stop|nahi\\w*|mana|nako|rehne do", `नहीं|ना${END}|मना|रहने|नको|नाही|चुप|बस करो`)],
];
/** Questions that a real agent talks its way around. */
const DODGES: Partial<Readonly<Record<Topic, Mood>>> = { interest: "interest", earn: "earn", catch: "catch", missed: "late", safe: "trust", pay: "pay", cost: "pay" };

const dodge = (topics: readonly Does[]) => topics.map((topic) => DODGES[topic as Topic]).find((mood) => mood !== undefined);
const isMood = (does: Does): does is Mood => does in agentText.en.moods;

function moodOf(text: string, topics: readonly Topic[], does: Does | null): Mood | null {
  // Prism has read the whole line. Our lists only look for words, and "I'll ask my friends" has none of them.
  if (does && isMood(does)) return does;
  // Anything else is a question that the agent won't answer.
  if (does && does !== "chat") return dodge([does]) ?? "other";
  return dodge(topics) ?? MOODS.find(([, some]) => some.test(text))?.[0] ?? (asks(text) ? "other" : null);
}

/** Lines that never leave the browser: something private, or a goodbye. */
export const staysHere = (line: string): boolean => PRIVATE.test(plain(line)) || GOODBYE.test(plain(line));

/** What the agent says to `line`, after everything it has `said`. */
export function agentReply({ lang, pushes, answers, facts }: Agent, line: string, said: readonly string[], reading?: Reading): string {
  const t = agentText[lang];
  const isNew = (some: string) => !said.some((before) => before.includes(some));
  const text = plain(line);
  const topics = topicsIn(line);
  const does = reading?.does ?? null;
  const straight = answers.filter((answer) => asksFor(answer, line, reading)).map((answer) => answer.text);
  // "How many days till the money comes?" isn't about the months of the loan. Prism can tell, and our lists can't.
  const small: readonly Does[] = does === null || straight.length > 0 ? topics : [does];
  const told = [...new Set([...straight, ...small.flatMap((topic) => facts[topic as Topic] ?? [])])];

  if (PRIVATE.test(text)) return t.safe;
  // Anyone who is worried, or who asks if this is real, gets the truth before anything else.
  if (MADE_UP.test(text) || does === "worried") return [t.made, ...told].join(" ");
  if (told.length > 0) {
    const nudge = straight.length > 0 ? t.nudges.find(isNew) : undefined;
    return [...(told.some(isNew) ? [] : [t.told]), ...told, ...(nudge ? [nudge] : [])].join(" ");
  }
  if (GOODBYE.test(text)) return t.bye;
  if (isYes(text) || does === "yes") return t.yes;
  const mood = moodOf(text, topics, does);
  // Three clear refusals are enough. After anything else, it keeps trying until it runs out of ways.
  const next = mood === "no" ? t.moods.no : [...(mood ? t.moods[mood] : []), ...pushes, ...t.pushes];
  return next.find(isNew) ?? t.bye;
}

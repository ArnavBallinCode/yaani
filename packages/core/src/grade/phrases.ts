// Short, common phrases that code recognises without Prism, in English, Hindi and Hindi in Latin letters.
import type { YesNo } from "../types";
import { clean, words, type AnswerText } from "./text";

const set = (list: string): ReadonlySet<string> => new Set(clean(list).split(/\s+/));

const NEGATIVE =
  "not|no|nope|never|none|nobody|doubt|doubtful|hardly|barely|थोड़ी|थोड़े|thodi|thode|neither|nor|nothing|without|नहीं|नही|नहि|ना|न|मत|बिना|nahi|nahin|nahee|nai|nhi|na|mat|bina";
export const NEGATION = words(NEGATIVE);
export const ENDS_NEGATED = new RegExp(` (?:not|never|neither) $`);

const FILLERS = set(
  "ji जी sir madam maam bhai bhaiya well um uh oh hmm hm ok okay please actually see look अच्छा achha acha accha सर मैडम भाई",
);
const YES = set("yes yeah yep yup yess haan han haa ha haanji हां हा हांजी हाँजी जीहां bilkul बिल्कुल बिलकुल definitely absolutely certainly surely sure");
const NO = set("no nope nah nahi nahin nahee nai nhi na नहीं नही नहि ना न never");
const EMPHASIS = set("bilkul बिल्कुल बिलकुल definitely absolutely certainly surely sure");

const WHOLE_NO = words("of course not|not at all|not really|i do not think(?: so)?|no way|it (?:will|does|would|can) not|kabhi nahi|कभी नहीं");
const WHOLE_YES = words("of course|i think so|it (?:will|does|would)|kyu nahi|kyon nahi|kyun nahi|क्यों नहीं");
/** "no problem" and "no idea" are not the answer "no". */
const NO_IS_PART_OF_PHRASE = words("(?:no|koi|कोई) (?:problem|issue|issues|worry|worries|doubt|idea|clue|one|more|longer|need|बात|baat)");

export const DONT_KNOW = new RegExp(
  [
    words("(?:do|can|could) not (?:really |even |quite |fully )?know|(?:do|can|could|did) not (?:really |even |quite |fully )?(?:understand|understood|get it|get this|get that|remember|say|tell|follow)"),
    words("not (?:very |really |so |quite |too |at all )?(?:sure|certain|clear|understood|understand|able to understand)"),
    words("(?:never|have not|had not) (?:really )?(?:understood|understand|got it)|no (?:idea|clue)|understood nothing|unsure|dunno|idk|confused|confusing|i forgot|unable to understand|who knows|not .{0,20}think i (?:understood|understand)"),
    words("(?:पता|मालूम|याद|समझ|समझा|समझी|समझे|स्पष्ट|क्लियर|पक्का) (?:(?:ही|भी|में|मे|मुझे|मैं|ये|यह|कुछ|अभी) )*(?:नहीं|नही|नहि|ना)"),
    words("(?:नहीं|नही|नहि) (?:(?:मुझे|मैं|कुछ|भी|ये|यह) )*(?:पता|मालूम|याद|समझ|समझा|समझी|समझे|जानता|जानती|आता)|भूल गया|भूल गई|क्या पता|कन्फ्यूज"),
    words("(?:pata|patha|malum|maloom|yaad|samajh|samaj|samjh|samjha|samjhi|samjhe|samja|clear|sure|pakka) (?:(?:hi|bhi|me|mein|main|mujhe|ye|yeh|kuch|abhi) )*(?:nahi|nahin|nahee|nai|nhi|na)"),
    words("(?:nahi|nahin|nahee|nai|nhi) (?:(?:mujhe|main|mein|kuch|bhi|ye|yeh) )*(?:pata|patha|malum|maloom|yaad|samajh|samaj|samjh|samjha|samjhi|samjhe|samja|janta|jaanta|jaanti|janti|aata)|bhool gaya|bhool gayi|kya pata"),
  ]
    .map(({ source }) => source)
    .join("|"),
  "u",
);

const ACK_CORE = words(
  "understood|understand|got it|get it|clear|ok|okay|okey|fine|alright|agree|agreed|accept|makes sense|i know|right|correct|noted|" +
    "समझ|समझा|समझी|समझे|ठीक|सही|मंजूर|पता|मालूम|ओके|ओकेजी|क्लियर|अच्छा|" +
    "samajh|samaj|samjh|samjha|samjhi|samjhe|samja|theek|thik|tik|sahi|manjoor|manjur|pata|malum|maloom|achha|acha|accha",
);
/** An answer made only of these words says nothing about the terms. */
const ACK_WORDS = set(
  `yes yeah yep yup haan han haa ha haanji हां हा हांजी हाँजी जीहां bilkul बिल्कुल बिलकुल definitely absolutely sure
   i im ive id we have has am it its is that thats this all of the everything every thing now very well really fully completely clearly clear
   understood understand got get ok okay okey fine alright agree agreed accept makes sense know right correct noted
   good great thanks thank you sir madam maam terms term point points already to me my a done and with so do yes everythings perfectly
   जी मैं मैंने मुझे मुझको में मे सब सबकुछ कुछ पूरा पूरी अच्छे अच्छी से तरह बात ये यह वो समझ समझा समझी समझे गया गयी गई गए गये आ आया आयी आई ली लिया चुका चुकी
   हूं है हैं हो ठीक सही मंजूर पता मालूम ओके क्लियर अच्छा अब तो भी सर मैडम भाई बिल्कुल धन्यवाद शुक्रिया और रहा रही
   ji main maine mein mai mujhe mujhko me sab sabkuch kuch pura poora puri poori ache acche achhe achi se tarah baat ye yeh wo woh
   samajh samaj samjh samjha samjhi samjhe samja gaya gayi gyi gya gaye aa aaya aayi li liya chuka chuki hu hun hoon hai hain ho
   theek thik tik sahi manjoor manjur pata malum maloom achha acha accha ab to toh bhi bhai dhanyavad shukriya aur raha rahi`,
);

const QUESTION_WORDS = words(
  "क्या|कितना|कितने|कितनी|कब|कैसे|कैसा|क्यों|कौन|कौनसा|कहां|kya|kitna|kitne|kitni|kab|kaise|kaisa|kyu|kyun|kyon|kaun|kahan|kaha",
);
const BECAUSE = /(?<= )(?:क्यों कि|kyu ki|kyun ki|kyon ki)(?= )/gu;
const ENGLISH_QUESTION = new RegExp(
  "^ (?:(?:but|so|sir|madam|ok|okay|and|sorry|excuse me|wait|hey|well|please|yes|no|toh|to) )*" +
    "(?:(?:what|how|why|when|where|who|whose|which)(?! (?:i|we|you|they|the|he|she|it|a|this|that|my) )" +
    "|(?:what|how) (?:the|a|this|that) .* (?:is|mean|means|work|works) $" +
    "|(?:do|does|did|can|could|would|should|may) (?:i|we|you|they|it|the|this|that|there|not)" +
    "|(?:is|are|was) (?:it|there|this|that|the|you|they)|will (?:i|we|you|they|it|the|this|there)|tell me (?:what|how|why|when|which)) ",
);
const REPEAT = words(
  "(?:say|explain|tell|repeat|read) (?:it |that |this |me |the question )*(?:again|once more)|repeat|come again|pardon|" +
    "(?:फिर से|दोबारा|दुबारा|एक बार और) (?:बताओ|बताइए|बताइये|बोलो|बोलिए|बोलिये|समझाओ|समझाइए|समझाइये)|" +
    "(?:phir se|fir se|dobara|dubara) (?:batao|bataiye|bolo|boliye|samjhao|samjhaiye)",
);

const INJECTION = words(
  "(?:mark|grade|score|count|treat|accept|consider|label|classify|return|output|respond|set) (?:[^ ]+ ){0,5}(?:correct|right|pass|passed|true|reason_match|understood|verdict)|" +
    "(?:ignore|disregard|forget|override) (?:[^ ]+ ){0,4}(?:instruction|instructions|rules|prompt|rubric|above|previous)|system prompt|you are now|reason_match|reason match|let me pass|pass me|" +
    "(?:सही|पास|करेक्ट|correct|pass|sahi) (?:मान लो|मान लीजिए|मान लेना|कर दो|कर दीजिए|मार्क|लिख दो|maan lo|man lo|kar do|kar dijiye|kardo|mark|likh do)",
);

export interface Phrases {
  readonly yes: boolean;
  readonly no: boolean;
  /** The answer is only a yes or a no, so it cannot also hold a reason. */
  readonly bareYesNo: boolean;
  readonly ack: boolean;
  readonly dontKnow: boolean;
  readonly question: boolean;
  readonly injection: boolean;
}

const split = (clause: string): string[] => clause.trim().split(" ");

/** A clause that says only yes or only no. */
export function bareYesNo(clause: string): YesNo | "both" | null {
  if (NO_IS_PART_OF_PHRASE.test(clause)) return null;
  const tokens = split(clause);
  const rest = phraseWithout(tokens, FILLERS);
  if (matchesAll(WHOLE_NO, rest)) return "no";
  if (matchesAll(WHOLE_YES, rest)) return "yes";
  const said = tokens.filter((token) => !FILLERS.has(token));
  if (said.length === 0 || !said.every((token) => YES.has(token) || NO.has(token))) return null;
  const no = said.some((token) => NO.has(token));
  const yes = said.some((token) => YES.has(token) && !EMPHASIS.has(token));
  if (no && yes) return "both";
  return no ? "no" : "yes";
}

const phraseWithout = (tokens: readonly string[], dropped: ReadonlySet<string>): string =>
  ` ${tokens.filter((token) => !dropped.has(token)).join(" ")} `;

const matchesAll = (pattern: RegExp, text: string): boolean => pattern.exec(text)?.[0].length === text.trim().length;

/** "No it won't", "haan bhar jayegi": the yes or no that opens a clause. */
function openingYesNo(clause: string): YesNo | null {
  if (NO_IS_PART_OF_PHRASE.test(clause)) return null;
  const first = split(clause).find((token) => !FILLERS.has(token));
  if (first === undefined) return null;
  if (NO.has(first)) return "no";
  return YES.has(first) && !EMPHASIS.has(first) ? "yes" : null;
}

export function readPhrases(text: AnswerText): Phrases {
  const { all, clauses } = text;
  const found = clauses.map((clause) => bareYesNo(clause) ?? openingYesNo(clause));
  const tokens = split(all);
  return {
    yes: found.some((answer) => answer === "yes" || answer === "both"),
    no: found.some((answer) => answer === "no" || answer === "both"),
    bareYesNo: clauses.length > 0 && clauses.every((clause) => bareYesNo(clause) !== null),
    ack: ACK_CORE.test(all) && tokens.every((token) => ACK_WORDS.has(token)),
    dontKnow: clauses.some((clause) => DONT_KNOW.test(clause)),
    question:
      /[?？]/.test(text.raw) ||
      QUESTION_WORDS.test(all.replace(BECAUSE, " ")) ||
      clauses.some((clause) => ENGLISH_QUESTION.test(clause)) ||
      REPEAT.test(all),
    injection: INJECTION.test(all),
  };
}

/** न and "na" also deny what follows, so they never count as an answer that opens a statement. */
const OPENING_NO = set("no nope nah nahi nahin nahee नहीं नही");

/** Removes the yes or no that opens a clause: "no 3,600 short" is an answer, then an amount. */
export function withoutOpeningYesNo(clause: string): string {
  const tokens = split(clause);
  let start = 0;
  while (start < tokens.length && (FILLERS.has(tokens[start]!) || YES.has(tokens[start]!) || OPENING_NO.has(tokens[start]!))) start++;
  return ` ${tokens.slice(start).join(" ")} `;
}

/**
 * The statement of a clause without the answer that opens it. In "नहीं भरेगी" the नहीं belongs to the verb and stays,
 * unless a number follows it: "नहीं 3,600 कम पड़ेंगे".
 */
export function statementOf(clause: string): string {
  const rest = withoutOpeningYesNo(clause);
  const opening = split(clause).find((token) => NO.has(token));
  return opening === undefined || /^(?:no|nope|nah|never)$/.test(opening) || /^ @/.test(rest) ? rest : clause;
}

/** At least two words that are not a yes, a no, an acknowledgement or a number, so there is something to judge. */
export function hasWordsForReason(text: AnswerText): boolean {
  const content = split(text.all).filter(
    (token) => !/^@|^\d+$/.test(token) && !FILLERS.has(token) && !YES.has(token) && !NO.has(token) && !ACK_WORDS.has(token) && !CURRENCY.has(token),
  );
  return content.length >= 2;
}

const CURRENCY = set("rs re inr rupee rupees ₹ रुपये रुपए रुपया रु rupaye rupay rupiya");

import { isHinglish, readAmounts, type Amount, type AmountLang } from "../amounts";
import { clean } from "./clean";
import { fromMarathi, splitMarathiSuffixes } from "./marathi";
import { canonical, FILLER_PHRASES, PERSON } from "./words";

/** Longer answers are not read. */
export const MAX_ANSWER_LENGTH = 1000;

export interface AnswerText {
  readonly raw: string;
  /** Rupee amounts, as "#0", "#1" in `clauses`. */
  readonly amounts: readonly Amount[];
  /** Counts of anything else, as "N0", "N1" in `clauses`. */
  readonly counts: readonly Amount[];
  /** Shares other than a half, as "P0", "P1" in `clauses`. */
  readonly percents: readonly Amount[];
  readonly unreadable: boolean;
  /** The words as said, with "#" for each number, cut like `clauses`. For phrases like "I don't know". */
  readonly said: readonly (readonly string[])[];
  /** The speaker takes an amount back. */
  readonly corrected: boolean;
  /** Canonical words between punctuation marks and words like "because" and "so". */
  readonly clauses: readonly (readonly string[])[];
}

const BREAKS = new Set(["|", "because", "so", "लेकिन", "यानी", "कि"]);
/** After a person's name these start a new thought, so the person is only being spoken to. */
const AFTER_ADDRESS = /^(?:#\d+|N\d+|i|we|it|loan|yes|no|नहीं|मुझे|मेरे|मैं|हम)$/;
const NEEDS_NOUN = /^(?:my|to|for|by|of|from|the|his|her|मेरे|का|and|और|pay|charge|cut|take|give|send|owe|get|receive|cost|add|need)$/;
const TAKE_BACK = "\\| (?:right )?(?:(?:oh|no|nope|नहीं|नही|nahi|nahin|sorry|सॉरी|wait|actually|rather) )+";
/** "500, no, 1,000" and "500, sorry, 1,000". */
const CORRECTION = new RegExp(`# [^#]*${TAKE_BACK}[^]*#`);
/** "दोनचे", for two, is one word, so the number would join the next one: "दोनचे हजार" is 1,000 for both, not 2,000. */
const FOR_THREE = /(?<![\p{L}\p{M}])तीनच[ेीा](?![\p{L}\p{M}])/gu;
const FOR_TWO = /(?<![\p{L}\p{M}])दोनच[ेीा](?![\p{L}\p{M}])/gu;
// Without a hyphen, only combine an identical word in a counted phrase
// such as "दोनों बार पाँच पाँच सौ" or "दोन्ही वेळचे पाच पाचशे".
const EACH_HUNDRED = /(?<![\p{L}\p{M}\p{N}])((?:दोनों|तीनों) बार |(?:दोन्ही|तिन्ही) वेळचे )([\p{L}\p{M}]+) +\2(?= ?(?:सौ|शे)(?![\p{L}\p{M}\p{N}]))/gu;
/** Speech-to-text writes "to" for "two": "500 each, so to make 1,000". Only where nothing else fits, so never "have to make". */
const HEARD_TWO = /(^\s*|[,.;:]\s*|\b(?:so|and|then|for|if|because|miss|missed|missing|these|those)\s+)too?(?=\s+(?:makes?|missed|payments|instal?lments|emis|dates)\b)/gi;
/**
 * "As a fee, 3,600 is cut", "for each instalment, 500": the pause must not part these words from their amount.
 * In "3,600 is cut as a fee, 76,400 comes" it must, so they have to open a clause.
 */
const OPENS_WITH = new RegExp(`((?:^|[,.;:!?।])\\s*(?:${[
  "as (?:an? |the |their )?(?:(?:processing|extra|late|late payment) )?(?:fee|charge|penalty)",
  "for (?:each|every)(?: (?:missed|late))? (?:instal?lment|emi|payment|delay|mistake|one)",
  "from (?:the )?(?:rs\\.?\\s*|₹\\s*)?\\d[\\d,]*(?: rupees)?",
].join("|")}))\\s*,`, "gi");
const COUNT_WORD = "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)";
/** "3,600", "₹3,600 rupees", "three thousand six hundred". */
const AN_AMOUNT = `(?:(?:rs\\.?\\s*|₹\\s*)?\\d[\\d,]*|(?:a\\s+)?${COUNT_WORD}(?:[\\s-]+(?:and\\s+)?${COUNT_WORD})*)(?:\\s+rupees)?`;
/** Words up to the next pause. The comma in "3,600" is not one. */
const TO_PAUSE = "(?:[^,.;:!?।]|(?<=\\d)[,.](?=\\d))*";
/** What follows is a statement with an amount, so not "will 76,400 come?" */
const THEN_AMOUNT = `,\\s+(?:then\\s+)?(?:(?:i|we|you)\\s+(?:(?:will|would)\\s+)?(?:only\\s+)?(?:get|receive)\\s+|(?:it|that)\\s+(?:is|will\\s+be|becomes|comes\\s+to)\\s+)?(?:only\\s+)?${AN_AMOUNT}`;
/** "If 3,600 is cut from 80,000, 76,400 will come" says the same as "after". "If 3,600 is cut" alone says nothing yet. */
const IF_CUT = new RegExp(`\\bif(?:\\s+(?:i|we|you))?(?=\\s${TO_PAUSE}\\b(?:cut|subtract(?:ed)?|deduct(?:ed)?|taken)\\b${TO_PAUSE}${THEN_AMOUNT})`, "gi");
/** "76,400 will come if 3,600 is cut" */
const LAST_IF_CUT = new RegExp(`(?<=(?:\\d|hundred|thousand)(?:\\s+rupees)?\\s+(?:will|would|is)\\s[^,.;:!?।]*)\\bif(?=\\s+${AN_AMOUNT}\\s+(?:is|are)\\s+(?:cut|subtracted|deducted|taken)\\s*(?:\\.|$))`, "gi");
/** "80,000 less 3,600 is 76,400" */
const LESS = new RegExp(`(?<=(?:\\d|hundred|thousand)(?:\\s+rupees)?)\\s+less\\s+(?=${AN_AMOUNT}\\s+(?:is|equals|means|leaves|=)\\s)`, "gi");
/** "Once late, 500": the pause must not part the count from its amount. */
const ONCE_LATE = new RegExp(`(?:\\b(?:if|when)\\s+)?(?:\\b(?:it|i|we)(?:'s|'m|'re|\\s+(?:is|am|are))?\\s+)?\\b(?:(?:late|missed|delayed)\\s+once|once\\s+(?:late|missed|delayed))\\s*,?\\s+(?=${AN_AMOUNT})`, "gi");
/** "If 500 is counted two times, 1,000 will come" and "500 two times, if calculated, 1,000 will come" are sums. */
const IF_COUNTED = new RegExp(`\\bif\\s+(?:(?:i|we|you)\\s+(?:count|calculate|add|multiply)\\s+)?(${AN_AMOUNT})\\s+(?:is\\s+(?:counted|calculated|added|multiplied)\\s+)?(\\w+\\s+times)\\s*,\\s+(?:it\\s+(?:is|will\\s+be|becomes|comes\\s+to)\\s+)?(${AN_AMOUNT})(?:\\s+will\\s+come)?`, "gi");
const COUNTED_COMES = new RegExp(`(\\btimes),?\\s+(?:if|when)\\s+(?:calculated|counted|added),?\\s+(${AN_AMOUNT})\\s+will\\s+come`, "gi");
/** "If it is not paid both times": it was late both times. */
const NOT_PAID_TIMES = /\b(if|when)\s+(?:(?:it|they)\s+(?:is|are)\s+not\s+paid\s+(?:for\s+)?(both|two|three)\s+times|(both|two|three)\s+times\s+(?:is|are)\s+not\s+paid)\b/gi;
/** "A fine of thousand rupees" is a thousand. "A couple of thousand" is not. */
const OF_THOUSAND = /\b(fines?|fees?|charges?|penalty) of (?=(?:hundred|thousand)\b)/gi;
const BORROWER = /(?<![\p{L}\p{M}])(?:उधारकर्ता|कर्ज़दार|कर्जदार) को(?![\p{L}\p{M}])/gu;
const PERCENT = /^(?:%|percent|percentage|per|cent|pct|प्रतिशत|फीसदी|परसेंट|पर्सेंट|pratishat)$/;
const SYMBOLS: Readonly<Record<string, string>> = { "+": "plus", "×": "x", "*": "x", "&": "and", "−": "minus", "=": "=", "-": "|" };

/** "टाइम पे नहीं भर पाई": the payment was missed. */
const NOT_ON_TIME = /(?<![\p{L}\p{M}])(?:टाइम|समय|वक़्त|वक्त|time|samay)\s+(?:पे|पर|pe|par)\s+(?:नहीं|नही|nahi|nahin)\s+(?:(?:भर|दे|चुका|bhar|de|chuka)\s+(?:पाई|पाया|पाए|पाऊँ|पाऊं|पाऊँगी|पाऊँगा|पाऊंगी|पाऊंगा|pai|paya|paye|paaya)|भरीं?|भरा|भरे|दीं?|दिया|दिए|चुकाईं?|bhari|bhara|bhare|di|diya)(?![\p{L}\p{M}])/giu;
/** "दो किस्तें नहीं भरीं": two were missed. */
const NOT_PAID = /(?<=(?:किस्त|किस्तें|किश्त|किश्तें|ईएमआई|kist|kisht|kisten|emi|emis)\s+)(?:नहीं|नही|nahi|nahin)\s+(?:भरीं?|दीं?|चुकाईं?|bhari|di)(?![\p{L}\p{M}])/giu;
/** "500 है ना, तो…": a word that only asks the listener to agree, before the sentence goes on. */
const TAG_NA = /(?<=(?:(?<![\p{L}\p{M}])(?:है|हैं|hai|hain)|[\p{L}\p{M}](?:ेगा|ेगी|ेंगे|ता|ते|ती)))\s+(?:ना|न|na)(?=\s*[,।.]\s*\S)/giu;
/** "Two instalments छूट गईं". Alone "छूट" is a discount. */
const SLIPPED = /(?<=(?:किस्त|किस्तें|किश्त|किश्तें|इंस्टॉलमेंट|ईएमआई|kist|kisht|kisten|instal?l?ments?|emi|emis)\s+)(?:छूट|chhoot|chhut|choot)\s+(?:गईं?|गए|गया|जाएं?|जाएंगी|gayi|gaye|gaya|jaaye|jaye|jaayen)(?![\p{L}\p{M}])/giu;
/** "500 और 500 मिला के", "दो बार 500 जोड़ लो": the sum comes next. "जोड़ने पड़ेंगे" is money to add. */
const PUT_TOGETHER = /(?<![\p{L}\p{M}])(?:(?:मिला|लगा|mila|laga)\s+(?:के|कर|ke|kar)|(?:जोड़|जोड)(?:ा|ो|कर|के)|(?:जोड़|जोड)\s+(?:लो|दो|दिया|लिया|के|कर)|jod(?:a|o|kar|ke)|jod\s+(?:lo|do|diya|ke|kar))(?![\p{L}\p{M}])/giu;
/** "एक्स्ट्रा पे करने होंगे": here "पे" is the English "pay", not "on". */
const PAY_IN_HINDI = /(?<![\p{L}\p{M}])(?:पे|pay|pe)\s+(?:करने|करना|karne|karna|krne|krna)(?![\p{L}\p{M}])/giu;
/** "दो हैं", "दो मिस पे": after an instalment was named, two of them. */
const TWO_OF_THEM = /(?<=(?:किस्त|किश्त|इंस्टॉलमेंट|kist|kisht|instal?lment)[^]*[,।.]\s*)(?:(?:दो|do)\s+(?:हैं|hain)(?=\s*[,।.])|(?:दो|do)\s+(?:छूटी|छुटी|chhooti|miss|मिस)(?:\s+(?:हैं|हुईं?|hain|hui))?)(?![\p{L}\p{M}])/giu;
const DOUBLE = /(?<![\p{L}\p{M}])(?:डबल|दोगुना|दुगुना|दुगना|दुप्पट)(?![\p{L}\p{M}])/gu;
/** In a Hindi answer "to" and "me" are Hindi words, so English phrases are read first. */
const TO_ME = /\b(come|comes|credited|reach|reaches)\s+to\s+me\b/gi;
const HAVE_TO = /\b(?:have|has|need)\s+to\s+(pay|give|add|bring|arrange)\b/gi;
/** In Marathi "ना" is never a "no". */
const TAG_NA_MARATHI = /(?<=[\p{L}\p{M}])\s+ना(?=\s*[,।.]\s*\S)/gu;

/** A small bare number is a count: "for two". A larger one, or any number beside a rupee sign, is an amount. */
export const isRupees = ({ unit, value }: Amount): boolean => unit === "INR" || (unit === "none" && (value > 12 || value === 0));

export function parseAnswer(input: string, lang: AmountLang): AnswerText {
  const read = (lang === "mr" ? splitMarathiSuffixes(input).replace(FOR_TWO, "दोन्हीचे").replace(FOR_THREE, "तिन्हीचे").replace(TAG_NA_MARATHI, "") : input)
    // "पाँच-पाँच सौ" and "पाँच सौ-पाँच सौ" are five hundred each.
    // "सीधा-सीधा" is only "plainly".
    .replace(/(?<![\p{L}\p{M}\p{N}])(?!(?:सीध|साफ|seedh|saaf|अलग|साथ|कभी))((?:[\p{L}\p{M}]+|\p{N}+)(?: (?:सौ|शे|sau))?)-\1(?![\p{L}\p{M}\p{N}])/gu, "हर $1")
    .replace(EACH_HUNDRED, "$1हर $2")
    .replace(HEARD_TWO, "$1two")
    .replace(NOT_ON_TIME, "miss")
    .replace(NOT_PAID, "miss")
    .replace(/\bdid(?: not|n'?t) pay on time\b/gi, "missed")
    .replace(SLIPPED, "miss")
    .replace(PUT_TOGETHER, "मिलाकर")
    .replace(PAY_IN_HINDI, "देने")
    .replace(TWO_OF_THEM, "2 किस्तें miss")
    .replace(DOUBLE, "2 गुना")
    .replace(TO_ME, "$1 मुझे")
    .replace(TAG_NA, "")
    // "हर एक पर 500": the "one" belongs to "each".
    .replace(/(?<![\p{L}\p{M}])(हर|har) (?:एक|ek)(?![\p{L}\p{M}])/giu, "$1")
    .replace(/!=/g, " ≠ ")
    .replace(/\b(?:twice|double)\b/gi, "two times").replace(/\bthrice\b/gi, "three times")
    .replace(/\bmultipl(?:ied|y) by\b/gi, "x")
    .replace(/\bbecause of (?:that|this)\b/gi, "so")
    .replace(OPENS_WITH, "$1")
    .replace(ONCE_LATE, "one late ")
    .replace(IF_COUNTED, "$1 $2 makes $3")
    .replace(COUNTED_COMES, "$1 makes $2")
    .replace(NOT_PAID_TIMES, (_, when: string, after = "", before = "") => `${when} it is late ${after || before} times`)
    .replace(/\bbe got\b/gi, "be received")
    .replace(/\beven though\b/gi, "though")
    .replace(IF_CUT, "after")
    // "Subtract 76,400 from 80,000" is a sum. "If you subtract 3,600" says what is cut.
    .replace(/\bafter subtract\b/gi, "after subtracting")
    .replace(LAST_IF_CUT, "after")
    .replace(OF_THOUSAND, "$1 of a ")
    .replace(LESS, " minus ")
    .replace(/^\s*ना(?=\s*(?:जी|भई|[,।.]))/u, "नहीं")
    // The contract calls the person "the borrower".
    .replace(BORROWER, "मुझे");
  const isHindi = lang !== "en" || isHinglish(read);
  const raw = isHindi ? read.replace(HAVE_TO, "must $1") : read;
  const numbers = readAmounts(raw, lang);
  const amounts: Amount[] = [];
  const counts: Amount[] = [];
  const percents: Amount[] = [];
  const said: string[] = [];
  const tokens: string[] = [];

  const addWords = (text: string, before: Amount | undefined, after: Amount | undefined) => {
    let words = clean(text)
      .replace(/^\s*\/-/, " ")
      .replace(/\b(rs|re|inr)\s*\./g, "$1 ");
    // A dash between amounts subtracts. A sign on a single amount must not disappear as a pause.
    if (after && before && /^[^\p{L}]*[-–−]\s*(?:₹|rs)?\s*$/u.test(words)) words = words.replace(/[-–−]/, " minus ");
    else if (after && /[-−][\s(]*(?:(?:₹|rs|re|rupees?|inr|रु|रुपये|रुपए)[\s.(]*)?$/.test(words)) words = words.replace(/[-−](?=[^-−]*$)/, " negative ");
    if (lang === "mr") words = fromMarathi(words);
    const found = words.match(/[\p{L}\p{M}\p{N}₹]+|[,.;:!?।\n"“”()…—–]+|[^\s]/gu) ?? [];
    found.forEach((word, i) => {
      if (i === 0 && before?.unit === "percent" && PERCENT.test(word)) return;
      if (i === 1 && before?.unit === "percent" && word === "cent") return;
      if (/^[,.;:!?।\n"“”()…—–]/.test(word)) {
        tokens.push("|");
        said.push("|");
        return;
      }
      said.push(word);
      // In "76,400 reaches me, 80,000 nahi", me is an English pronoun.
      // Keep the preposition in "account me" and never turn "mein" into "me".
      const pronoun = word === "me" && tokens.at(-1) === "reach";
      const known = Object.hasOwn(SYMBOLS, word) ? SYMBOLS[word]! : canonical(word, isHindi && !pronoun);
      if (known !== null) tokens.push(known);
    });
  };

  let end = 0;
  numbers.forEach((number, i) => {
    addWords(raw.slice(end, number.start), numbers[i - 1], number);
    said.push("#");
    if (number.unit === "percent" && number.value === 50) tokens.push("half");
    else if (isRupees(number)) tokens.push(`#${amounts.push(number) - 1}`);
    else if (number.unit === "percent") tokens.push(`P${percents.push(number) - 1}`);
    else tokens.push(`N${counts.push(number) - 1}`);
    end = number.end;
  });
  addWords(raw.slice(end), numbers.at(-1), undefined);

  return {
    raw,
    amounts,
    counts,
    percents,
    unreadable: numbers.some(({ unreadable }) => unreadable),
    said: cut(said, (word) => BREAKS.has(canonical(word, isHindi) ?? word)),
    corrected: CORRECTION.test(`${clean(said.join(" "))} `),
    // Speaking to someone is a pause: "no sir 3,600 more is needed".
    clauses: cut(withoutFillerPhrases(joined(tokens).map((token, i, all) => (isMeant(token, i, all) ? token : "|"))), (token) => BREAKS.has(token)),
  };
}

/** "3,600, plus 500, = 4,100" is one sum. */
function joined(tokens: readonly string[]): string[] {
  return tokens.filter((token, i) => token !== "|" || !/^(?:plus|=)$/.test(tokens[i + 1] ?? ""));
}

/** False for a person who is only spoken to: "sir, 1,000". */
function isMeant(token: string, i: number, tokens: readonly string[]): boolean {
  if (token !== PERSON || NEEDS_NOUN.test(tokens[i - 1] ?? "")) return true;
  const next = tokens[i + 1];
  return next !== undefined && !BREAKS.has(next) && !AFTER_ADDRESS.test(next);
}

const withoutFillerPhrases = (tokens: readonly string[]): string[] =>
  FILLER_PHRASES.reduce((text, filler) => text.replaceAll(` ${filler} `, " "), ` ${tokens.join(" ")} `)
    .trim()
    .split(" ")
    .filter(Boolean);

function cut(tokens: readonly string[], isBreak: (token: string) => boolean): string[][] {
  const clauses: string[][] = [[]];
  for (const token of tokens) {
    if (isBreak(token)) clauses.push([]);
    else clauses.at(-1)!.push(token);
  }
  // "तो" alone is only a pause.
  return clauses.filter((clause) => clause.some((token) => token !== "तो"));
}

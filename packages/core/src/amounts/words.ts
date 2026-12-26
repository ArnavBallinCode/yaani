// The English and Hindi number words are adapted from Samjha's src/lib/numbers.ts, with its
// author's permission, and extended with more spellings.
import { foldDevanagari, foldRoman, normaliseWord } from "./normalise";

export type CountUnit = "months" | "instalments" | "days" | "years" | "percent" | "times";

/** Everything a word can mean next to a number. One word may have several roles. */
export interface Word {
  num?: number;
  /** An English number word, so "twenty five" and "two fifty" combine. Hindi words never do. */
  english?: true;
  /**
   * The number word is also an ordinary word, so it needs evidence that it is a number.
   * "article": एक, one. "other": दो (give), do, saath (with).
   */
  weak?: "article" | "other";
  scale?: number;
  /** "thousands": fine after a number, never a number alone. */
  plural?: true;
  /** सवा, साढ़े, पौने: added to the number that follows. */
  fraction?: number;
  /** "half", "quarter" */
  part?: number;
  unit?: CountUnit;
  currency?: true;
  and?: true;
  or?: true;
  a?: true;
  /** May stand between a small count and its unit: "two missed instalments". */
  adjective?: true;
  /**
   * May stand before a bare "thousand". After any other word a bare multiplier is unreadable,
   * because the word is probably a number we could not read, not 1 × 1000.
   */
  lead?: true;
}

/** A language's words. Tables listed first in ../amounts.ts win when they disagree on a role. */
export interface WordTable {
  fold: (word: string) => string;
  words: Map<string, Word>;
}

export type Row = [spellings: string, word: Word];

/** `numbers` holds 0, 1, 2 and so on, separated by spaces, with "|" between spellings. */
export function table(fold: WordTable["fold"], numbers: string, english: boolean, rows: Row[]): WordTable {
  const words = new Map<string, Word>();
  const add = (spellings: string, word: Word) => {
    for (const s of spellings.split("|")) {
      const known = words.get(fold(s));
      if (known?.num !== undefined && word.num !== undefined && known.num !== word.num) {
        throw new Error(`"${s}" is listed as both ${known.num} and ${word.num}`);
      }
      words.set(fold(s), { ...known, ...word });
    }
  };
  numbers
    .trim()
    .split(/\s+/)
    .forEach((s, num) => add(s, english ? { num, english } : { num }));
  for (const [spellings, word] of rows) add(spellings, word);
  return { fold, words };
}

const TENS = ["twenty", "thirty", "forty|fourty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const ONES = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

export const ENGLISH = table(
  normaliseWord,
  `zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen
   sixteen seventeen eighteen nineteen`,
  true,
  [
    ...TENS.map((s, i): Row => [s, { num: (i + 2) * 10, english: true }]),
    // "seventysix"
    ...TENS.flatMap((tens, i) =>
      ONES.map((one, j): Row => [
        tens.split("|").map((t) => t + one).join("|"),
        { num: (i + 2) * 10 + j + 1, english: true },
      ]),
    ),
    ["one", { weak: "article" }],
    ["hundred", { scale: 100 }],
    ["thousand|hazaar|hazar|hajaar|hajar", { scale: 1e3 }],
    ["lakh|lac", { scale: 1e5 }],
    ["crore|karod", { scale: 1e7 }],
    ["million", { scale: 1e6 }],
    ["hundreds", { scale: 100, plural: true }],
    ["thousands", { scale: 1e3, plural: true }],
    ["lakhs|lacs", { scale: 1e5, plural: true }],
    ["crores", { scale: 1e7, plural: true }],
    ["millions", { scale: 1e6, plural: true }],
    ["half", { part: 0.5 }],
    ["quarter", { part: 0.25 }],
    ["and", { and: true, lead: true }],
    ["or|minus|plus", { or: true, lead: true }],
    ["a|an", { a: true, lead: true }],
    ["₹|rs|re|inr|rupee|rupees|rupess|rupes", { currency: true, lead: true }],
    ["month|months", { unit: "months", lead: true }],
    ["instalment|instalments|installment|installments|emi|emis", { unit: "instalments", lead: true }],
    ["day|days", { unit: "days", lead: true }],
    ["year|years", { unit: "years", lead: true }],
    ["%|percent|percentage|pct", { unit: "percent", lead: true }],
    ["time|times", { unit: "times", lead: true }],
    // "Per hundred", "for every hundred".
    ["per|each|every", { lead: true }],
    ["missed|unpaid|skipped|late|monthly|full|whole|remaining|other|such", { adjective: true }],
    ["more|extra|additional", { adjective: true, lead: true }],
    [
      `the|is|was|be|about|around|approximately|roughly|nearly|almost|only|just|exactly|another|to|for|by
       |than|over|under|pay|cost|costs|charge|fee|total|yes|no|not|it|its|me|get|short|maybe|equals|means|mean|make|makes|comes|owe|bank|company|they|we|i|so
       |both|them|that|this|altogether|overall|becomes|penalty|penalties|charges|gives|spend|lose|sir|madam|okay|ok|then|will|would`.replace(/\s/g, ""),
      { lead: true },
    ],
  ],
);

export const HINDI = table(
  foldDevanagari,
  `शून्य|ज़ीरो|जीरो एक दो तीन चार पांच|पान्च छह|छः|छ|छे|छै|छ्ह सात आठ नौ
   दस ग्यारह|ग्यारा बारह|बारा तेरह चौदह|चौदा पंद्रह|पन्द्रह|पंद्रा|पन्द्रा सोलह|सोला सत्रह|सतरह|सत्रा अठारह|अठारा उन्नीस|उन्नीश
   बीस इक्कीस बाईस|बायीस तेईस|तेयीस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस|उन्तीस
   तीस इकतीस|इकत्तीस|इक्तीस बत्तीस तैंतीस|तेंतीस|तेत्तीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस|उनचालीस|उन्तालीस
   चालीस इकतालीस|इक्तालीस बयालीस|ब्यालीस तैंतालीस|तिरालीस|तेंतालीस चवालीस|चौवालीस|चौंतालीस पैंतालीस छियालीस|छयालीस सैंतालीस अड़तालीस उनचास|उन्चास
   पचास इक्यावन|इकावन|इक्यावान बावन तिरेपन|तिरपन|त्रेपन चौवन|चव्वन|चउवन पचपन छप्पन सत्तावन अट्ठावन उनसठ|उनसठ्ठ
   साठ इकसठ|इकसठ्ठ बासठ तिरसठ|तिरेसठ|त्रेसठ चौंसठ पैंसठ छियासठ|छयासठ सड़सठ|सरसठ अड़सठ उनहत्तर|उनत्तर
   सत्तर इकहत्तर|इकत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर|पिचहत्तर|पछत्तर छिहत्तर|छियत्तर|छिअत्तर सतहत्तर|सतत्तर अठहत्तर|अठत्तर उन्यासी|उनासी|उन्नासी
   अस्सी इक्यासी|इकासी बयासी|ब्यासी तिरासी चौरासी पचासी|पिचासी छियासी सत्तासी|सतासी अट्ठासी नवासी
   नब्बे|नव्वे इक्यानवे|इक्यानबे|इक्यान्वे|इकानवे बानवे|बानबे|बान्वे तिरानवे|तिरानबे|तिरान्वे चौरानवे|चौरानबे|चौरान्वे पचानवे|पचानबे|पंचानवे|पंचानबे|पचान्वे|पिचानवे छियानवे|छियानबे|छियान्वे सत्तानवे|सत्तानबे|सत्तान्वे अट्ठानवे|अट्ठानबे|अट्ठान्वे निन्यानवे|निन्यानबे|निन्यान्वे|निन्नानवे`,
  false,
  [
    ["एक", { weak: "article" }],
    ["दो", { weak: "other", lead: true }],
    ["डेढ़|डेड़|ढेड़", { num: 1.5 }],
    ["ढाई|अढ़ाई", { num: 2.5 }],
    ["सवा", { fraction: 0.25 }],
    ["साढ़े|साड़े", { fraction: 0.5 }],
    ["पौने|पौन", { fraction: -0.25 }],
    ["आधा|आधे", { part: 0.5 }],
    ["सौ", { scale: 100 }],
    ["हज़ार", { scale: 1e3 }],
    ["लाख", { scale: 1e5 }],
    ["करोड़", { scale: 1e7 }],
    // English words as speech recognition writes them in Hindi text.
    ["हंड्रेड", { scale: 100 }],
    ["थाउज़ेंड|थाउजैंड", { scale: 1e3 }],
    ["और", { and: true, lead: true }],
    ["या|माइनस", { or: true, lead: true }],
    ["रुपये|रुपए|रुपया|रुपय|रुपयों|रुपयो|रूपये|रूपए|रूपया|रूपयों|रुपैया|रुपैये|रु|रू", { currency: true, lead: true }],
    ["महीना|महीने|महीनों|महिना|महिने|माह|मास|मंथ|मंथ्स", { unit: "months", lead: true }],
    ["किस्त|किस्तें|किस्तों|किश्त|किश्तें|किश्तों|क़िस्त|ईएमआई|इंस्टॉलमेंट|इंस्टॉलमेंट्स|इन्स्टॉलमेंट|इंस्टालमेंट|तारीख|तारीखें|तारीखों", { unit: "instalments", lead: true }],
    ["दिन|दिनों", { unit: "days", lead: true }],
    ["साल|सालों|वर्ष|वर्षों", { unit: "years", lead: true }],
    ["प्रतिशत|फ़ीसदी|फ़ीसद|परसेंट|पर्सेंट", { unit: "percent", lead: true }],
    ["बार|गुना|दफ़ा", { unit: "times", lead: true }],
    ["छूटी|छूटीं|हुई|हुईं|मिस|लेट|बाकी|बकाया|मासिक|पूरे|पूरी", { adjective: true, lead: true }],
    ["ज़्यादा|एक्स्ट्रा|अतिरिक्त", { adjective: true, lead: true }],
    // "हर सौ पर": for every hundred.
    ["हर|प्रति", { lead: true }],
    [
      "है|हैं|तो|सिर्फ|केवल|बस|करीब|लगभग|कुल|मुझे|जी|हां|नहीं|का|की|के|को|से|में|भी|फीस|चार्ज|जुर्माना|कम|ये|यह|वो|वह|यानी|यानि|मतलब|शायद|लिए|दोनों|पर|पे|मैं|हम|बैंक|कंपनी|मेरे|तक|अगर|फिर|अब|इसलिए|मिलाकर|लगेंगे|होंगे|पास|टोटल|ऊपर|अलावा|अलग|साथ|देने|देना|भरने|भरना|चुकाने|चुकाना|पड़ेंगे|पड़ेगा|होगा|हुआ|हुए|बनेगा|बनता|लगेगा|लगता|आएंगे|जाएंगे|मिलेंगे|दूंगा|दूंगी|पेनल्टी|फाइन|क्योंकि|सर|मैडम|भाई|यार|अरे",
      { lead: true },
    ],
  ],
);

export const HINDI_ROMAN = table(
  foldRoman,
  `shunya|jeero ek do teen char paanch|panch chhe|chheh saat aath nau|nou
   das|dus gyarah|gyara|gyaarah|igyarah barah|baarah terah|teraah chaudah|chauda|choudah pandrah|pandra|pandhrah solah|sola satrah|satra|satarah atharah|athara|attharah unnees|unnis
   bees ikkees|ikkis|ekkis|ikkish baees|bais|baais teis|teyis|teees|teiis chaubees|chaubis|choubis pachchees|pachees|pacchis chhabbees|chhabis sattaees|sattais|satais atthaees|athais|atthais|athaees untees|unatees|unnatis
   tees ikattees|iktees|ikatees|ektis battees|batis taintees|tentis|taitis|tetis chauntees|chautees|chountis paintees|paitis|pentis chhattees|chhatis saintees|saitis|sentis adtees|artees|adatees|aratis untalees|unchalis|untaalis
   chalees|chaalis iktalees|ikatalis|ektalis bayalees|byalis taintalees|taitalis|tentalis chavalees|chauvalis|chawalis paintalees|paitalis|pentalis chhiyalees|chhialis|chhayalis saintalees|saitalis|sentalis adtalees|artalis|adatalis|aratalis unchaas|unachas
   pachaas ikyavan|ikyawan|ikavan|ikkyavan baavan|bawan tirepan|tirpan|trepan chauvan|chavvan|chouvan pachpan|pachapan chhappan sattavan|satavan atthavan|athavan|athaavan unsath|unasath
   saath iksath|ikasath basath|baasath tirsath|tiresath|tresath chaunsath|chausath|chounsath painsath|paisath|pensath chhiyasath|chhiasath sadsath|sarsath|sadasath adsath|arsath|adasath unhattar|unahattar|unattar
   sattar ikhattar|ikahattar|ikhatar bahattar|bahatar|bahtar tihattar|tihatar chauhattar|chohattar|chouhattar pachhattar|pachattar|pachahattar|pichhattar|pichattar chhihattar|chhiyattar|chhehattar|chhiattar satattar|satahattar|sathattar athattar|athahattar|athhattar unyasi|unasi|unnasi
   assi ikyasi|ikasi|ikkyasi bayasi|byasi tirasi|tiraasi chaurasi|chourasi pachasi|pichasi chhiyasi|chhiasi sattasi|satasi atthasi|athasi navasi|nawasi
   nabbe|navve ikyanve|ikyanave|ikyanbe|ikanve|ikyaanve banve|baanve|banave|banbe tiranve|tiranave|tiranbe chauranve|chauranave|chauranbe|chouranve pachanve|pachanave|pachanbe|panchanve|pichanve chhiyanve|chhiyanave|chhiyanbe|chhianve sattanve|sattanave|sattanbe atthanve|athanve|atthanave|athanbe ninyanve|ninyanave|ninyanbe|ninnyanve`,
  false,
  [
    ["ek", { weak: "article" }],
    ["do", { weak: "other", lead: true }],
    ["saath", { weak: "other", lead: true }],
    ["dedh|derh|dedha", { num: 1.5 }],
    ["dhai|adhai|arhai", { num: 2.5 }],
    ["sawa", { fraction: 0.25 }],
    ["saadhe|saade|saarhe|sadhe|sade", { fraction: 0.5 }],
    ["paune|pone|paun", { fraction: -0.25 }],
    ["aadha|aadhe", { part: 0.5 }],
    ["sau|sou", { scale: 100 }],
    ["hazaar|hazzar", { scale: 1e3 }],
    ["laakh|lac", { scale: 1e5 }],
    ["karod|karor|crore", { scale: 1e7 }],
    ["aur", { and: true, lead: true }],
    ["ya", { or: true, lead: true }],
    ["rupaye|rupaiya|rupay|rupiya|rupya|rupaya|rupe|rupai|rupiye|rupye|rupaiye|rupayon", { currency: true, lead: true }],
    ["mahina|mahine|mahino|mahinon|maah", { unit: "months", lead: true }],
    ["kist|kisht|kistein|kishten|kisten|kiston|kishton|kisto|kishto", { unit: "instalments", lead: true }],
    ["din|dino|dinon", { unit: "days", lead: true }],
    ["saal|saalon|varsh", { unit: "years", lead: true }],
    ["pratishat|feesadi|parsent", { unit: "percent", lead: true }],
    ["baar|guna|dafa", { unit: "times", lead: true }],
    ["chhuti|chhooti|hui|miss|baaki|pure|puri|zyada|jyada", { adjective: true, lead: true }],
    [
      "hai|hain|toh|to|sirf|keval|bas|kareeb|karib|lagbhag|kul|mujhe|ji|haan|nahi|ka|ki|ke|ko|se|mein|me|bhi|fees|charge|jurmana|kam|ye|yeh|wo|woh|yaani|yani|matlab|shayad|liye|dono|par|main|hum|bank|company|mere|tak|agar|phir|ab|isliye|milakar|lagenge|honge|paas|upar|alawa|alava|alag|dene|dena|bharne|bharna|chukane|chukana|padenge|padega|hoga|hua|hue|banega|banta|lagega|lagta|aayenge|jayenge|milenge|dunga|doonga|dungi|kyunki|bhai|yaar",
      { lead: true },
    ],
  ],
);

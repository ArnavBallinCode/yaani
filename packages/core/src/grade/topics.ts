// What a statement means for a question, beyond a plain yes or no: "76,400 is enough" says yes, the loan covers it.
import type { YesNo } from "../types";
import { bareYesNo, NEGATION, statementOf } from "./phrases";
import { clean, words } from "./text";

export interface Topic {
  /** The side a right answer takes, for amount steps too. */
  readonly expected: YesNo;
  readonly says: (clause: string) => YesNo | null;
  /** The right amount in the wrong role: "3,600 reaches me", "76,400 short". */
  readonly wrongRole: (clause: string, isAskedFor: boolean) => boolean;
  /** The words rule out the right reason, whatever Prism says: "the full fees". */
  readonly refutesReason: (all: string) => boolean;
  /**
   * Finished statements that hold a "not" of their own, so it must not reach a number beside them.
   * "नहीं होगा" alone is not one: "3,600 नहीं होगा" denies the number.
   */
  readonly closedStatement: RegExp | null;
}

const COVERS = words(
  "cover|covers|covered|covering|enough|sufficient|suffice|complete|completed|is fine|is ok|is okay|is good|will do|works|manage|all i need|" +
    "भर जाएगी|भर जाएगा|भर जायेगी|भर जाएंगे|भरेगी|भरेगा|भरेंगे|भर पाएगी|भर पाएगा|भर पाऊंगा|भर पाऊंगी|भर सकते|हो जाएगी|हो जाएगा|हो जायेगा|हो पाएगी|हो पाएगा|पूरी होगी|पूरा होगा|पूरी|पूरा|काफी|पर्याप्त|चल जाएगा|चल जाएगी|चलेगा|चलेगी|भर जाती|भर जाता|हो जाता|हो जाती|" +
    "bhar jayegi|bhar jaegi|bhar jaayegi|bhar jayega|bhar jaega|bharegi|bharega|bhar payegi|bhar payega|bhar paunga|bhar paungi|ho jayega|ho jaega|ho jayegi|ho jaegi|ho payega|ho payegi|pura|poora|puri|poori|kaafi|kafi|chal jayega|chal jayegi|chalega|chalegi|bhar jati|bhar jaati|bhar jata|ho jata|ho jaata|ho jati",
);
const NO_TROUBLE = words("no (?:problem|problems|issue|issues|doubt|worries|worry)|कोई (?:दिक्कत|समस्या|बात) नहीं|koi (?:problem|dikkat|baat|issue) nahi");
const SHORT = words("short|shortage|shortfall|कम पड़ेंगे|कम पड़ेगा|कम पड़ेगी|कम पड़|कम पड़ते|कम रहेंगे|kam pad|kam padenge|kam padega|kam padegi|kam parenge|kam rahenge");
const LESS = words("short|less|fewer|shortage|shortfall|cut|deducted|fee|fees|कम|कटेगी|कट|कटेंगे|कटकर|काट|फीस|kam|kat|katega|kategi|katenge|kaat|katke|katkar|fees");
const ARRIVES = words(
  "reach|reaches|receive|received|receives|get|gets|arrive|arrives|come|comes|left over|extra left|remaining|" +
    "आएंगे|आएगा|आयेंगे|आयेगा|मिलेंगे|मिलेगा|मिलेगी|बचेंगे|बचेगा|aayenge|aaenge|ayenge|aenge|aayega|aaega|ayega|milenge|milega|bachenge|bachega",
);
const MORE = words("more|extra|और|ज़्यादा|aur|zyada|jyada");

const DOES_NOT_COVER = new RegExp(
  clean(
    "(?<= )(?:(?:will|does|would|can) not be (?:fully |completely )?covered(?: (?:with|by|from))?|(?:will|does|would|can) not cover (?:it|(?:the )?(?:full |whole |entire )?(?:course )?(?:fee|fees|cost|amount))" +
      "|(?:(?:पूरी|पूरा) (?:फीस )?(?:नहीं|नही) (?:हो|होगी|होगा)|(?:नहीं|नही) (?:भर|भरेगी|भरेगा|भरेंगे))(?: (?:जाएगी|जाएगा|पाएगी|पाएगा|पाऊंगा|पाऊंगी|सकते))?" +
      "|(?:(?:puri|poori|pura|poora) (?:fees )?(?:nahi|nahin) (?:ho|hogi|hoga)|(?:nahi|nahin) (?:bhar|bharegi|bharega))(?: (?:jayegi|jayega|payegi|payega|paunga|paungi|sakte))?)(?= )",
  ),
  "gu",
);

const COURSE_FEE: Topic = {
  expected: "no",
  says(clause) {
    if (NO_TROUBLE.test(clause)) return "yes";
    // "नहीं भरेगी 3,600 कम पड़ेंगे" is two statements without a pause.
    const rest = clause.replace(DOES_NOT_COVER, " ").replace(/ +/g, " ");
    const statement = statementOf(rest);
    const negated = NEGATION.test(statement);
    if (rest !== clause) return SHORT.test(statement) && negated ? "yes" : "no";
    if (SHORT.test(statement)) return negated ? "yes" : "no";
    if (COVERS.test(statement)) return negated ? "no" : "yes";
    return null;
  },
  wrongRole: (clause, isAskedFor) => (isAskedFor ? ARRIVES.test(clause) && !LESS.test(clause) : SHORT.test(clause) || MORE.test(clause)),
  refutesReason: () => false,
  closedStatement: DOES_NOT_COVER,
};

const NOTHING = words(
  "nothing|free|no (?:extra |more |other |exit )?(?:charge|charges|fee|fees|money|payment|penalty|cost|need)|not (?:have|need) to pay|refund|refunded|get back|back|" +
    "कुछ नहीं|कुछ भी नहीं|मुफ्त|फ्री|वापस|kuch nahi|kuch bhi nahi|muft|wapas|vapas|wapis",
);
const PAYS = words(
  "pay|paying|owe|charged|देना|देने|देनी|दूंगा|दूंगी|लगेंगे|लगेगा|लगेगी|dena|dene|deni|dunga|dungi|lagenge|lagega|lagegi",
);
const WHOLE = words("full|whole|all|everything|पूरी|पूरा|पूरे|सारी|सारे|सब|puri|poori|pura|poora|pure|saari|saare|sab");
const HALF = words("half|50|50%|fifty|आधा|आधी|आधे|पचास|aadha|aadhi|aadhe|adha|adhi|pachas|pachaas");

const EXIT_FEE: Topic = {
  expected: "yes",
  says(clause) {
    const statement = statementOf(clause);
    if (NOTHING.test(clause) || NOTHING.test(statement)) return "no";
    if (!PAYS.test(statement)) return null;
    if (!NEGATION.test(statement)) return "yes";
    return WHOLE.test(statement) ? null : "no";
  },
  wrongRole: () => false,
  refutesReason: (all) => WHOLE.test(all) && !HALF.test(all),
  closedStatement: null,
};

/** The two documents have one yes/no point each. Check 2 of the loan has no yes or no in it. */
export function topicOf(question: string): Topic | null {
  if (question.startsWith("loan.check1")) return COURSE_FEE;
  if (question.startsWith("gym.check1")) return EXIT_FEE;
  return null;
}

export const statements = (topic: Topic | null, clauses: readonly string[]): YesNo[] =>
  topic === null
    ? []
    : clauses.filter((clause) => bareYesNo(clause) === null).map(topic.says).filter((side) => side !== null);

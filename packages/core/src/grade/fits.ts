// Whether code knows every word of a Hindi or Hinglish answer, and what the words beside each amount make of it.
// One small word turns an answer around ("76,400 tak", "3,600 wapas"), and a model can read over it.
// So Prism is only asked about an answer that already holds here, and then both have to agree.
import { clean } from "./clean";
import type { AnswerText } from "./text";

type Words = ReadonlySet<string>;
type Clause = readonly string[];
type Rewrites = readonly (readonly [pattern: RegExp, to: string])[];
/** What the contract calls the amount behind "#0": "arrives", "cut" and so on. */
type RolesOf = (amount: string) => readonly string[];
/** What the words beside each amount say that it is: { "#0": ["cut"] }. */
export type RolesSaid = Readonly<Record<string, readonly string[]>>;

const words = (list: string): Words => new Set(clean(list).trim().split(/\s+/));
/** Matches whole words in a clause that starts and ends with a space. */
const phrase = (pattern: string): RegExp => new RegExp(`(?<= )(?:${clean(pattern)})(?= )`, "gu");
const isAmount = (word: string): boolean => /^#\d+$/.test(word);

/** "76,400 aayenge na" only asks the listener to agree. */
const TAG = new RegExp(`(?<= (?:${clean("है|हो|हुए|होंगे|जाएंगे|पडेंगे|आएंगे|मिलेंगे|लगेंगे|कटेंगे|देंगे|लेंगे|रहेंगे")}) )(?:na|ना|न) $`, "u");

/** Turns set phrases into one word, so that no part of them can be taken for something else. */
const rewrite = (clause: Clause, rewrites: Rewrites): Clause =>
  rewrites.reduce((text, [pattern, to]) => text.replace(pattern, to).replace(/ +/g, " "), ` ${clause.join(" ")} `.replace(TAG, "")).split(" ").filter(Boolean);
/** "Samajh gaya" says nothing about the amounts after it. */
const UNDERSTOOD: Rewrites = [[phrase("(?:समझ|samajh) (?:(?:आ|में) )*जाएंगे"), ""]];

function upTo<T>(list: readonly T[], isEnd: (item: T) => boolean): readonly T[] {
  const end = list.findIndex(isEnd);
  return end < 0 ? list : list.slice(0, end);
}

const differentAmounts = ({ amounts }: AnswerText): number => new Set(amounts.map(({ value }) => value)).size;

// ── Will the loan cover the course fee? ─────────────────────────────────────

const LACKING = "<lacking>";
const NOT_COMING = "<not-coming>";
const LESS_THAN = "<less-than>";
/** What an amount has to be, by the words beside it. */
const COMES = words("मिलेंगे मिल mil आएंगे आ देंगे remaining पहुंचेंगे भेजेंगे credit जमा jama");
const FALLS_SHORT = words("कम short shortage shortfall gap deficit");
const COURSE_BESIDE: Readonly<Record<string, Words>> = {
  arrives: new Set([...COMES, LACKING]),
  cut: words("कटने कट cut कटकर काट काटेंगे कटेंगे minus घटाकर घटाने रख रखेगा rakhega रखेंगे rakhenge rok रोक rokega रोकेगा लेंगे processing fee"),
  short: new Set([...FALLS_SHORT, ...words("फर्क चाहिए जेब इंतजाम जुटाने")]),
  needed: new Set([...words("course bill fee लिए हिसाब चाहिए"), LACKING, NOT_COMING, LESS_THAN]),
  loan: new Set(["loan", NOT_COMING]),
};
const BESIDE_ANY: Words = new Set(Object.values(COURSE_BESIDE).flatMap((list) => [...list]));
/** These end what is said about one amount. */
const NEW_THOUGHT = words("है और तो पर जो जबकि jabki = equals means बराबर");
const COURSE_WORDS: Words = new Set([
  ...BESIDE_ANY, ...NEW_THOUGHT,
  ...words(`का में से वो मुझे हमें मेरे आपको aapko तुम्हें tumhe bank account lender company amount पैसे total net final charge
    हाथ पास itna itne इतना इतने वाले पड पडेंगे जाएंगे हो होंगे होने होकर होते हुए करके करने करेगा रह रहे रहेंगे simple calculation after`),
]);
/** "Itna hi chahiye" and "paise mil jayenge" say that all is well, so they need an amount beside them. */
const NEEDS_AMOUNT: Words = new Set([...COMES, ...words("चाहिए जेब इंतजाम जुटाने")]);
const COURSE_REWRITES: Rewrites = [
  ...UNDERSTOOD,
  [phrase("loan देने (?:wala|वाला|वाले)"), "lender"],
  [phrase("नहीं (?:(?:होंगे|हो पाएगी) cover|cover (?:होंगे|हो पाएगी|करेगा))(?! नहीं)"), LACKING],
  [phrase("(?:(?:पूरे|course|का) )*(?:fee|bill|course) नहीं (?:भरेगी|(?:भर|हो) पाएगी)"), LACKING],
  [phrase("(?:(?:पूरे|full|total) (?:(?:tarah|तरह) (?:से )?|(?:पैसे|amount|fee|bill) )?)?(?:काफी|cover) नहीं(?: (?:हो|करके) पाएगी)?"), LACKING],
  [phrase("(?:पूरे|full) (?:(?:पैसे|amount|fee|course|का) )*नहीं(?: (?:भर|हो|करके|चुका|दे) पाएगी| भरेगी)?(?: (?:मिलेंगे|आएंगे|होंगे|पडेंगे))?"), LACKING],
  [phrase("नहीं (?:मिलेंगे|आएंगे|देंगे|(?:मिल|mil|आ) (?:जाएंगे|रहे))"), NOT_COMING],
  // "The course will be done" is a yes.
  [phrase("(?:course|fee|bill) (?:का )?(?:हो|मिल|mil|आ) जाएंगे|(?:course|bill) (?:हो|होंगे)"), "<covered>"],
  [phrase("(?:non|नॉन) (?:refundable|रिफंडेबल)(?= fee)|(?:refundable|रिफंडेबल) नहीं(?: है)?"), ""],
  [phrase("processing (?:fee|charge) का लिए"), "processing fee"],
  [phrase("(?:देने|भरने) का लिए"), "लिए"],
  [phrase("(?:(?:processing )?(?:fee|charge) )?का बाद(?! में)"), "after"],
  [phrase("पहले(?= (?:#\\d+ )?(?:(?:processing|fee|charge) )*(?:कट|cut|काट|काटेंगे|कटेंगे|रख) )"), ""],
  [phrase("(?:और|extra) (?:चाहिए|(?:देने|भरने) (?:पडेंगे|होंगे))"), "चाहिए"],
  [phrase("कम (?:मिलेंगे|आएंगे|(?:मिल|mil|आ) रहे)"), "कम"],
  // "76,400, jo 80,000 se kam hai" compares. "3,600 se kam" is a limit.
  [new RegExp(`(?<= #\\d+ )से (?:कम|short)(?= )`, "gu"), LESS_THAN],
  [phrase("(?:sanctioned|approved) (?:loan|amount)"), "loan"],
  [phrase("loan (?:से|में)(?! से)"), "से"],
  [phrase("(हो|कट|cut) चुका"), "$1"],
  [phrase("(?:it )?(?:is )?not enough"), LACKING],
  [phrase("निकल करके"), "cut"],
  // "3,600 minus karke 76,400 hota hai" is what remains.
  [phrase("(minus|cut|कट) करके (#\\d+)(?= (?:है|होंगे|होते))"), "$1 है $2 remaining"],
];
/** "80,000 mein se 3,600 katega": what may come out of what. */
const OUT_OF: Readonly<Record<string, readonly string[]>> = { loan: ["cut", "arrives"], needed: ["short"] };
const MINUS: Readonly<Record<string, readonly string[]>> = { loan: ["cut"], needed: ["arrives"] };

const courseClauses = ({ clauses }: AnswerText): readonly Clause[] =>
  clauses.map((clause) => rewrite(clause, COURSE_REWRITES)).map((clause, i) => (i === 0 ? withoutNo(clause) : clause));

/** "Course fee ke liye 3,600 kam" also says what the amount is short of. */
const GAP_FOR_COURSE = new RegExp(` (?:course|fee|bill) ${clean("का")} ${clean("लिए")} #\\d+ (?:${clean("का")} )?(?:${[...FALLS_SHORT].join("|")}) `, "u");

/** Null when a word is unknown or an amount doesn't fit. One amount alone also needs "it falls short", or what it is short of. */
export function courseFeeSaid(text: AnswerText, rolesOf: RolesOf): RolesSaid | null {
  const clauses = courseClauses(text);
  if (differentAmounts(text) < 2 && !saysItFallsShort(text) && !clauses.some((clause) => GAP_FOR_COURSE.test(` ${clause.join(" ")} `))) return null;
  const isKnown = clauses.every((clause) => {
    const hasAmount = clause.some(isAmount);
    return clause.every((word) => isAmount(word) || (COURSE_WORDS.has(word) && (hasAmount || !NEEDS_AMOUNT.has(word))));
  });
  if (!isKnown) return null;
  const said = clauses.flatMap((clause) => clause.flatMap((word, at) => (isAmount(word) ? [[word, courseRoles(clause, at, rolesOf)] as const] : [])));
  return said.every(([, roles]) => roles.length > 0) ? Object.fromEntries(said) : null;
}

const thoughtsIn = (clause: Clause): readonly Clause[] => clause.reduce<readonly Clause[]>(
  (thoughts, word) => (NEW_THOUGHT.has(word) ? [...thoughts, []] : [...thoughts.slice(0, -1), [...thoughts.at(-1)!, word]]), [[]]);
/** "To kam padega", in words of its own. */
export function saysItFallsShort(text: AnswerText): boolean {
  const saidNo = /^(?:no|नहीं)$/.test(text.clauses[0]?.[0] ?? "");
  return courseClauses(text).flatMap(thoughtsIn).some((thought) => fallsShort(thought, saidNo));
}

const FALLING = words("पड पडेंगे रहेंगे हो होंगे जाएंगे");
const CHARGED = words("processing fee charge");
/** "Fee kam hai" only says that the fee is low. */
function fallsShort(thought: Clause, saidNo: boolean): boolean {
  if (thought.some((word) => isAmount(word))) return false;
  if (thought.includes(LACKING)) return true;
  const has = (list: Words) => thought.some((word) => list.has(word));
  return has(FALLS_SHORT) && !has(CHARGED) && (saidNo || has(FALLING));
}

/** The no that opens an answer is read apart from its amounts. "No 3,600 gap" denies the gap, so it stays. A yes stays too, and is never known. */
function withoutNo(clause: Clause): Clause {
  if (clause.join(" ") === "no") return [];
  // "Nahi hoga, 3,600 katenge." After an amount the same words may take it back.
  if (clause.join(" ") === "नहीं होंगे") return [LACKING];
  return clause.slice(upTo(clause, (word) => word !== "नहीं").length);
}

function courseRoles(clause: Clause, at: number, rolesOf: RolesOf): readonly string[] {
  const roles = rolesOf(clause[at]!);
  const after = upTo(clause.slice(at + 1), isAmount);
  const next = clause[at + 1 + after.length];
  const between = after.join(" ");
  const pairs = !next ? null : between === "minus" ? MINUS : /^(?:का )?(?:में|से|में से)$/.test(between) ? OUT_OF : null;
  if (pairs) return roles.filter((from) => pairs[from]?.some((to) => rolesOf(next!).includes(to)));
  const thought = (list: Clause): Clause => upTo(list, (word) => NEW_THOUGHT.has(word) || isAmount(word)).filter((word) => BESIDE_ANY.has(word));
  // Hindi verbs come after the amount. "Fee 80,000 hai" has its word before it.
  const told = thought(after);
  const beside = told.length > 0 ? told : thought(clause.slice(0, at).toReversed());
  return beside.length === 0 ? [] : roles.filter((role) => beside.every((word) => COURSE_BESIDE[role]?.has(word)));
}

// ── How much extra for the missed instalments? ──────────────────────────────

const EACH = "<each>";
const TOTAL = "<total>";
const SUM = "<sum>";
const ONE = "<one>";
const ALL = "<all>";
const COUNTS: Readonly<Record<string, number>> = { ek: 1, एक: 1, do: 2, दो: 2, दोनों: 2, teen: 3, तीन: 3, teeno: 3, tino: 3, तीनों: 3 };
/** What is said for one instalment at a time. */
const PER_ONE = words(`${ONE} हर per अलग each doosre dusre दूसरे दूसरी पहली पहले`);
const MISSED = words("miss late overdue slip pending skip");
const EXTRA = words("charge extra penalty total");
const TO_PAY = words("देने लगेंगे पडेंगे भरने");
const CHARGE_WORDS: Words = new Set([
  ...PER_ONE, ...MISSED, ...EXTRA, ...TO_PAY,
  ...words(`${ALL} ${SUM} का है में से पर तो और वो सो मुझे हमें भी if अगर agar यदि itna इतना instalments payments due times cross बदले badle wajah वजह taur तौर अपनी simple calculation add charged
    हुए होने होकर होते हो kiya kiye किया किए करने करके करेगा जाएंगे fee final net पैसे amount bank lender company
    लग पड होंगे रहेंगे बने बन लेंगे कटेंगे कट cut हिसाब लिए मिलाकर जोडने पूरे = equals`),
]);
const MAKES_TOTAL = words(`${ALL} total पूरे मिलाकर = equals`);
/** "Ek kist 500 ki hai" is the instalment itself, "do baar 1,000" is 2,000, and "500 times 1" is only 500. */
const ANOTHER_SUM = new RegExp([
  "instalments (?:<each>|<total>)", "(?:<each>|<total>) का (?:(?:<one>|<all>) )?instalments",
  "<all> (?:times |x |गुना )?<total>", "<total> (?:<all>|x|times|गुना|multiply|plus)", "<total> (?:extra|charge|penalty) <all> (?:times )?(?:लगेंगे|देने|पडेंगे)",
  "<each> (?:x|times|गुना|multiply) <one>", "<one> (?:x|गुना|multiply) <each>",
].map((pattern) => ` ${pattern} `).join("|"), "u");

/** The charge for one and the charge for all are told apart. One amount alone needs the number missed and that it is to pay. */
export function lateChargeSaid(text: AnswerText, rolesOf: RolesOf, missed: number): RolesSaid | null {
  const named = (word: string): string => {
    if (isAmount(word)) return rolesOf(word).includes("each") ? EACH : rolesOf(word).includes("total") ? TOTAL : word;
    const count = /^N\d+$/.test(word) ? text.counts[Number(word.slice(1))]?.value : COUNTS[word];
    return count === 1 ? ONE : count === missed ? ALL : word;
  };
  const rewrites: Rewrites = [
    ...UNDERSTOOD,
    [phrase("(?:payments|instalments) नहीं (?:kiya|kiye|किया|किए|हुए|हो)"), "miss"],
    [phrase(`${EACH}(?: (?:plus|और) ${EACH}){${missed - 1}}`), SUM],
    [phrase(`${ALL} (?:times |x )${EACH}`), SUM],
    [phrase(`${EACH} (?:x|times|गुना|multiply|का) ${ALL}(?: times)?`), SUM],
  ];
  const clauses = text.clauses.map((clause, i) => (i === 0 && clause[0] === "yes" ? clause.slice(1) : clause).map(named));
  if (clauses.some((clause) => ANOTHER_SUM.test(` ${clause.join(" ")} `))) return null;
  // Said twice, the total may be meant twice.
  if (clauses.flat().filter((word) => word === TOTAL).length > 1) return null;
  const said = clauses.map((clause) => rewrite(clause, rewrites));
  const all = said.flat();
  const has = (...lists: readonly Words[]) => all.some((word) => lists.some((list) => list.has(word)));
  if (differentAmounts(text) < 2 && !(all.includes(ALL) && has(MISSED, words("payments instalments")) && has(EXTRA, TO_PAY))) return null;
  const fits = said.every((clause, i) => clause.every((word, at) => {
    if (word === EACH) return isForOne(clause, at, said.slice(0, i));
    if (word === TOTAL) return isForAll(clause, at, said.slice(0, i), all.some((other) => other === EACH || other === SUM));
    return CHARGE_WORDS.has(word);
  }));
  return fits ? Object.fromEntries(text.clauses.flat().filter(isAmount).map((word) => [word, rolesOf(word)])) : null;
}

const isNamed = (word: string): boolean => word === EACH || word === TOTAL || word === SUM;
const isCount = (word: string): boolean => word === ALL || PER_ONE.has(word);
/** The words just before an amount, nearest first, back to the last amount. "Ek miss hua, to 500" has them before the pause. */
const inClause = (clause: Clause, at: number): Clause => upTo(clause.slice(0, at).toReversed(), isNamed);
const beforePause = (clause: Clause, at: number, earlier: readonly Clause[]): Clause =>
  clause.slice(0, at).some(isNamed) ? [] : upTo(earlier.toReversed(), (list) => list.some(isNamed)).flatMap((list) => list.toReversed());

/** "Har ek ka 500", "500 har date ka". Never "do ka 500". */
function isForOne(clause: Clause, at: number, earlier: readonly Clause[]): boolean {
  const after = upTo(clause.slice(at + 1), isNamed);
  const count = [...inClause(clause, at), ...after, ...beforePause(clause, at, earlier)].find(isCount);
  return count !== undefined && PER_ONE.has(count);
}

/** "Do ka 1,000", "total 1,000", or any 1,000 in an answer that also gives the charge for one. Never "har baar 1,000". */
function isForAll(clause: Clause, at: number, earlier: readonly Clause[], givesEach: boolean): boolean {
  const before = [...inClause(clause, at), ...beforePause(clause, at, earlier)];
  const after = upTo(clause.slice(at + 1), isNamed);
  if (PER_ONE.has(before.find(isCount) ?? "") || after.some((word) => PER_ONE.has(word))) return false;
  return givesEach || [...before, ...after].some((word) => MAKES_TOTAL.has(word));
}

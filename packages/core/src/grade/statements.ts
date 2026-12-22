// The statements code understands, for each question. This is a list of what may be said, not of what may not:
// a clause that matches nothing here is unknown, and an answer with an unknown clause never passes.
//
// In a pattern, "#" is a rupee amount and "N" is a count. Words are in the canonical spelling of ./words.
import type { Topic } from "../types";

export type Role =
  | "amount" // the amount as an answer: "1,000", "1,000 extra", "I will pay 6,750"
  | "short" | "arrives" | "cut" | "needed" | "loan" | "denied" // the course fee's amounts
  | "each" // 500 for one instalment
  | "half" // the amount is half of the one before
  | "sum" // working: see ./sums
  | "yes" | "no" | "reason" | "context";

export interface Statement {
  readonly role: Role;
  /** Indexes into the text's amounts and counts. */
  readonly amounts: readonly number[];
  readonly counts: readonly number[];
  readonly clause: string;
}

type Row = readonly [role: Role, ...patterns: string[]];

const any = (...options: string[]): string => `(?:${options.join("|")})`;
/** Up to `max` of these phrases, each followed by a space. */
const before = (max: number, ...options: string[]): string => `(?:${any(...options)} ){0,${max}}`;
/** Up to `max` of these phrases, each after a space. */
const after = (max: number, ...options: string[]): string => `(?: ${any(...options)}){0,${max}}`;

// ---- Any question ----

const T = any("#", "N", "half");
const OP = any("plus", "minus", "x", "times", "into", "गुना", "and(?: again)?", "और", "of");
const RESULT = `(?: ${any("=", "is", "equals", "make", "makes", "that make", "that makes", "that is", "है", "होंगे", "हो जाएंगे")} #${after(2, "total", "extra", "in total")})?`;
const COMMON: Row[] = [
  ["yes", "yes(?: yes)*"],
  ["no", "(?:still )?(?:no|नहीं)(?: (?:no|नहीं))*", "i do not think", "of course not", "no way", "not really", "not at all"],
  ["sum", `${T} ${OP} ${T}(?: ${OP} ${T})*${RESULT}`, "# में से # (?:घटाओ|घटाया|घटाएं|minus)", "(?:subtract|take away) # from #", "# का half"],
];

// ---- Amounts to pay: the late charge and the gym's exit fee ----

const pay = (count: string, own: { before?: string[]; after?: string[] } = {}): string => {
  const subject = any("it", "that", "this", "which", "total(?: charge| penalty| fee)?", "(?:extra |late )?(?:charge|fee|penalty)", "answer", "amount");
  const be = any("is", "will be", "would be", "comes to", "come to", "will come to", "becomes", "make", "makes", "will cost", "=");
  const payer = `${any("i", "we", "you")} (?:(?:will|would|have to|will have to|would have to|need to|must|should) )?(?:pay|owe)`;
  const mustPay = "(?:i |we |you )?(?:will |would )?have to (?:pay|give)";
  return (
    before(3,
      `${subject} ${be}`, payer, mustPay, "pay", be, "total(?: of)?", "extra", "charge of", "penalty of", "they (?:will )?(?:charge|add)(?: me)?",
      "मुझे", "हमें", "और", "charge", "late fee",
      `for ${count}`, "for both(?: of them| instalments)?", `(?:if )?(?:i |we |you )?miss ${count}`, "N (?:instalments|times) miss(?: (?:किया|किए|हुए|होंगे))?",
      "दोनों का(?: मिलाकर| लिए)?", `${count} का(?: लिए)?`, ...(own.before ?? [])) +
    "#" +
    after(4,
      "more", "extra", "total", "in total", "in all", "altogether", "all together", "और", "ज्यादा(?= (?:लगेंगे|देने))",
      "(?:का )?(?:total )?(?:late )?(?:charge|penalty|fee)", "as (?:late )?(?:charge|penalty|fee)",
      "(?:more |extra )?(?:will|would) be (?:charged|added|extra|there)", "will apply", "(?:will )?(?:have|has) to be paid", "will be",
      `(?:for|in) ${count}`, "for both(?: of them| instalments| together)?",
      "(?:on top of|apart from|without|not counting) (?:my |two )?instalments", "plus instalments(?: which i still have to pay)?",
      "लगेंगे", "देने (?:होंगे|पडेंगे|है)", "है", "होंगे", "हो जाएंगे", `${count} का(?: लिए)?`, "दोनों का(?: लिए)?", "मिलाकर", ...(own.after ?? []))
  );
};

const EACH = any("each", "each times", "each instalments", "for each(?: (?:one|instalments|times|miss|miss instalments))?", "every times", "per instalments", "for every instalments");
const ONE = "for one(?: (?:instalments|times))?";

// ---- Late charge ----

const MISSED = `N(?: (?:late|miss))?(?: (?:instalments|months|times|payments|charge|of them))?(?: (?:are )?miss)?`;
const LATE_CHARGE: Row[] = [
  ["each",
    `(?:(?:it is|they (?:will )?(?:charge|add)) )?#(?: (?:charge|extra))? (?:${EACH}|${ONE}|हर instalments(?: का)?)`,
    `(?:(?:for )?each(?: one| instalments| times)?|each times (?:you|i) miss they add|हर (?:instalments|times)(?: का| पर)?) #(?: (?:charge|extra|है|लगेंगे))?`,
    `(?:${MISSED} का )?# minus # करके`],
  ["amount", pay(MISSED)],
  ["denied", `(?:it |that )?(?:is |will be )?not #`, "# नहीं"],
  ["context",
    `(?:(?:if |for |there are |i |we |you |अगर |मैंने )*)${MISSED}(?: (?:किया|किए|हुए|है|का))?`,
    "(?:if )?(?:i |we |you )?miss N (?:times|instalments)", "that is lot(?: for me)?", "all together", "altogether", "in total",
    "(?:my |two )?instalments are separate", "i still (?:owe|have to pay) (?:my |two )?instalments", "instalments (?:which )?i still have to pay"],
];

// ---- Gym exit fee ----

const LEFT = any("left", "remaining", "that are left", "still left", "बाकी", "बचे", "बाकी है", "बचे है");
const REMAINING = any(
  "(?:all )?(?:remaining|left|balance)(?: N)? months(?: fee| payment)?",
  `(?:all )?N (?:remaining )?months(?: fee)?(?: ${LEFT})?`,
  `(?:all )?months(?: fee)? ${any(LEFT, "that remain", "remaining")}`,
  "(?:what|whatever)(?: months)? (?:is|are) (?:left|remaining|balance)",
  "(?:fee|money|पैसे) (?:that (?:is|are) )?(?:left|remaining)", "remaining (?:fee|money|पैसे)", "rest(?: of (?:months|fee))?",
);
const HALF_OF_REMAINING = any(
  `half(?: of)?(?: (?:full |whole |total )?(?:fee|money|पैसे|amount|payment)(?: of| for)?)? ${REMAINING}`,
  `half(?: for| of) ${REMAINING}`,
  // बचे हुए 9 महीने का आधा, जितने महीने बचे हैं उनका आधा
  "(?:जितने )?(?:बाकी|बचे)(?: हुए)?(?: पूरे)?(?: N)? months का (?:fee का )?half(?: fee| पैसे| हिस्सा)?",
  "(?:जितने )?(?:N )?months (?:बाकी|बचे)(?: हुए)?(?: है)?(?: उनका)? half(?: fee| पैसे| हिस्सा)?",
  "(?:जितने )?(?:N )?months (?:बाकी|बचे)(?: हुए)? है उनका (?:fee का )?half(?: fee| पैसे)?",
  "N months का half(?: fee| पैसे)?",
);
const HAVE_TO_PAY = any("(?:i |we )?(?:will )?have to (?:pay|give)", "(?:मुझे )?देने (?:होंगे|पडेंगे|है)", "(?:i |we )(?:will )?pay");
const EXIT_FEE: Row[] = [
  ["reason", `${before(1, "i (?:will |have to )?pay", "they (?:will )?take", "it is", "that is", "मुझे")}${HALF_OF_REMAINING}${after(1, "i have to (?:pay|give)", "will have to be paid", "देने (?:होंगे|पडेंगे|है)", "लगेंगे", "है")}`],
  ["half",
    `(?:and )?half(?: of (?:it|that))?(?: (?:is|=|means))? #`, "(?:और )?उनका half(?: (?:है|होंगे))? #",
    `half(?: of)? # (?:is|=|makes) #`, "half #", `(?:# का )half #`,
    `${HALF_OF_REMAINING} (?:is|=|means) #`],
  ["each", `#${after(1, "more")} ${any("for each months", "each months", "each", "per months", "for every months", "every months")}`, "हर months #"],
  ["amount", pay(any(`N(?: remaining)? months(?: ${LEFT})?`), { before: ["full amount is", `N months(?: ${LEFT})? means`], after: ["to leave", "to cancel", "for leaving"] }), `(?:remaining |बाकी )?N months का # (?:होते है|होंगे|है)`],
  ["no", "(?:i )?(?:pay |owe )?nothing(?: more)?(?: to pay)?", "कुछ (?:भी )?नहीं(?: (?:देने|लगेंगे))?(?: (?:है|होंगे|पडेंगे))?", "no (?:charge|fee|penalty)"],
  ["yes", HAVE_TO_PAY, "(?:it is )not free"],
  ["context", "no refund", `N(?: remaining)? months(?: ${LEFT}| are left)?(?: means)?`, `(?:बाकी |बचे )N months`],
];

// ---- Course fee ----

const LENDER = any("they", "bank", "company", "lender", "loan company", "वो", "bank वाले", "company वाले");
const EARLY = any(
  "first", "beforehand", "before", "already", "in advance", "from (?:it|loan|that|loan amount|loan itself|loan money|loan पैसे)",
  "before (?:they |bank )?(?:give|send|pay)(?: me)?(?: loan| it| पैसे| loan पैसे)?", "before (?:giving|sending|paying)(?: me)?(?: loan| it| पैसे| loan पैसे)?",
);
const CUT = any("cut", "deduct", "take", "keep", "will cut", "will deduct", "will take", "will keep");
const IS_CUT = `(?:(?:is|are|will be|get|will get|gets) )?${any("cut", "deducted", "taken", "taken out")}`;
const KATEGA = any("कट जाएंगे", "कट जाते है", "कटेंगे", "कटते है", "कटती है", "कट रहे है", "काट लेते है", "काट लेंगे", "काटेंगे", "काटते है", "कट का आएंगे", "कटकर आएंगे");
const HAND = any("in hand", "(?:in|into|to) (?:my )?(?:bank )?account", "me", "to me", "in my hand");
const FULL_MONEY = any("(?:full|whole|all)(?: (?:amount|पैसे|loan|loan amount))?", "पूरे(?: पैसे)?");
const COVER = any("cover", "be covered", "be enough", "be sufficient", "be complete");
const COURSE = any("it", "all", "fully", "full", "(?:full |whole )?(?:course )?fee", "full amount");
const COURSE_FEE: Row[] = [
  ["short",
    `${before(1, "(?:i|we|it|that|this|there|पैसे) (?:will be|would be|am|is|are|will fall|would fall|falls|fall)", "(?:will be|would be)")}(?:short|less|shortage)(?: by| of) #${after(1, "than i need", "than #")}`,
    `${before(1, "(?:i|we|it|that|this|there) (?:will be|would be|am|is|are)", "you are", "still")}#(?: (?:will be|would be|is|are|will fall))? ${any("short", "less", "miss", "needed", "shortage", "lacking")}${after(1, "than i need", "than course fee", "than #", "out of #", "from my side")}`,
    "(?:i|we|you) (?:will |would )?(?:still )?need (?:another |extra |more )#", "(?:i|we|you) (?:will |would )?(?:still )?need # (?:more|extra)",
    "# (?:more|extra) (?:is |will be |would be )?(?:needed|required)",
    `(?:i|we) (?:will |would )?(?:have to|need to|must) (?:add|put|arrange|find|bring)(?: in)? #${after(2, "more", "extra", "myself", "from my(?: own)? (?:जेब|side)")}`,
    `(?:i|we) (?:will |would )?(?:have to|need to|must) (?:pay|give) #${after(1, "more", "extra")}(?: ${any("myself", "more", "extra", "from my(?: own)? (?:जेब|side)")})`,
    "minus #",
    `${before(2, "मुझे", "अभी भी", "फिर भी")}# (?:का )?${any("कम", "shortage")}(?: ${any("पडेंगे", "पड जाएंगे", "पड रहे है", "होंगे", "है", "आएंगे", "रहेंगे", "रहेगा", "rahega", "rahenge", "हो जाएंगे")})?`,
    `# में से # कम(?: ${any("पडेंगे", "है", "होंगे", "आएंगे")})?`,
    `${before(2, "मुझे", "अभी भी")}# और ${any("चाहिए", "लगेंगे", "देने (?:होंगे|पडेंगे)", "डालने पडेंगे")}`,
    `(?:मुझे )?# (?:मुझे )?अपनी जेब से (?:डालने|देने|लगाने|भरने) (?:पडेंगे|होंगे)`],
  ["arrives",
    `(?:(?:i|we|you) )?(?:(?:will|would|can) )?(?:get|receive|have)(?: ${HAND})? (?:full |whole )?#${after(1, HAND)}(?: instead of #)?`,
    `(?:${HAND} (?:is )?)?(?:full |whole )?# (?:(?:will|would) )?(?:come|reach|arrive)${after(1, HAND)}`,
    `# (?:is|will be) (?:receive|credited)${after(1, HAND)}`, `${HAND} is #`,
    `${before(2, "मुझे", "मेरे", "हाथ में", "account में", "bank में", "पूरे")}# ${any("आएंगे", "मिलेंगे", "आ जाएंगे", "आते है", "मिलते है")}${after(1, "हाथ में", "account में")}`],
  ["cut",
    `(?:${LENDER} )?(?:first )?${CUT} #${after(1, "as (?:processing )?fee", "for (?:processing )?fee")}${after(1, EARLY)}`,
    `# (?:(?:processing )?fee )?${IS_CUT}${after(1, "as (?:processing )?fee")}${after(1, EARLY)}`,
    `(?:processing )?fee (?:is |of |take )#(?: ${IS_CUT}${after(1, EARLY)})?`, "# (?:is |as )?(?:processing )?fee", "it will come after cut #", "# कट का (?:आएंगे|मिलेंगे)",
    `${before(3, LENDER, "जो", "processing", "fee", "का", "पहले")}#${after(3, "processing", "fee", "का", "पहले")} ${KATEGA}`],
  ["needed", "(?:i|we|you) need (?:full )?#(?: for (?:it|(?:course )?fee|course))?", "course fee is #", "(?:मुझे )?# चाहिए", "course का fee # है"],
  ["loan", "loan(?: amount)? is(?: of| for)? #", "loan of #", "loan # का है", "# का loan है"],
  ["denied",
    "not (?:full )?#", "(?:(?:it|this|that|loan|पैसे) )?(?:will|would|does|can) not cover (?:full )?#", "(?:i|we) (?:will|would|do) not (?:get|receive|have) (?:full )?#",
    `(?:(?:i|we) (?:will |would )?(?:get|receive) )?less than #(?: (?:will |would )?(?:come|reach)${after(1, HAND)})?`,
    `(?:full )?# (?:will|would|do|does) not (?:come|reach)${after(1, HAND)}`, "(?:पूरे )?# नहीं(?: (?:आएंगे|मिलेंगे))?"],
  ["reason",
    `(?:${LENDER} )?(?:first )?${CUT} (?:(?:their|some|its|processing) )*(?:fee|charge)${after(2, EARLY)}`,
    `(?:(?:their|some|processing) )*(?:fee|charge) ${IS_CUT}${after(2, EARLY)}`,
    "(?:processing )?fee (?:that|which) is cut",
    `${before(3, LENDER, "जो", "processing", "पहले")}(?:fee|charge) (?:पहले )?${KATEGA}`,
    `(?:it|पैसे) will come after (?:cut )?(?:processing )?fee(?: is cut)?`],
  // Less than the full amount arrives.
  ["reason",
    `(?:i|we) (?:will|would|do) not (?:get|receive) ${FULL_MONEY}`, `${FULL_MONEY} (?:will|would|do|does) not (?:come|reach|arrive|be receive)${after(1, HAND)}`,
    `less (?:amount |पैसे )?(?:will )?(?:come|reach|arrive)${after(1, HAND)}`, "(?:i|we) (?:will |would )?(?:get|receive) less(?: amount| पैसे)?",
    "पूरे (?:पैसे )?नहीं (?:आएंगे|मिलेंगे)", "पैसे पूरे नहीं (?:आएंगे|मिलेंगे)", "कम पैसे (?:आएंगे|मिलेंगे)", "पैसे कम (?:आएंगे|मिलेंगे)"],
  ["no",
    `(?:(?:it|that|this|loan|पैसे|loan पैसे|they|(?:full |whole )?(?:course )?fee) )?(?:will|would|do|does|can|could) not(?: (?:${COVER}|be))?${after(2, COURSE)}`,
    `(?:(?:it|that|which|this) )?(?:is )?not (?:enough|sufficient|fully|full|all of it)(?: for ${COURSE})?`,
    `# ${any("is not enough", "is not sufficient", "will not be enough", "would not be enough", "will not cover (?:it|(?:full |whole )?(?:course )?fee)")}(?: for ${COURSE})?`,
    `(?:full |whole )?(?:course )?fee will not be covered (?:with|by|from) #`,
    "(?:i|we) (?:will|would|do) not have enough(?: पैसे)?", "(?:it|that much|this much|पैसे) (?:will be|will fall|would be|falls) short", "(?:उतने |उतना )?कम (?:पडेंगे|पड जाएंगे)",
    `${before(4, "loan", "से", "# से", "# में", "पूरे", "fee", "पैसे", "का", "अभी भी", "course")}नहीं ${any("भरेगी", "भर पाएगी", "भर जाएंगे", "होंगे", "हो पाएगी", "हो जाएंगे")}`,
    "(?:# )?काफी नहीं(?: (?:है|होंगे))?"],
  ["context", "rest will come", "बाकी आ जाएंगे"],
  ["yes",
    `(?:(?:it|that|this|loan|पैसे|loan पैसे|(?:full |whole )?(?:course )?fee) )?(?:will |would |does |is )?(?:${COVER}|covered|enough)${after(1, COURSE)}`,
    `${before(3, "loan", "से", "पूरे", "fee", "पैसे")}(?:भरेगी|भर जाएंगे|हो जाएंगे)`, "(?:it|loan) (?:will|does)"],
];

const compile = (rows: readonly Row[]) =>
  rows.map(([role, ...patterns]) => ({
    role,
    pattern: new RegExp(`^(?:${patterns.map(spell).join("|")})$`),
  }));

/** Nukta and nasal signs as in `clean`. "#" and "N" stand for their numbered tokens. */
const spell = (pattern: string): string =>
  pattern.normalize("NFD").replace(/\u093c/g, "").replace(/ँ/g, "ं").replace(/#/g, "#\\d+").replace(/N/g, "N\\d+");

const KNOWN: Readonly<Record<Topic["kind"], ReturnType<typeof compile>>> = {
  course_fee: compile([...COURSE_FEE, ["amount", "(?:(?:it|that) (?:is|will be|would be) |वो |बस )?#(?: (?:है|होंगे))?"], ...COMMON]),
  late_charge: compile([...LATE_CHARGE, ...COMMON]),
  exit_fee: compile([...EXIT_FEE, ...COMMON]),
};

/** What a clause may be cut after when no pause was written: a Hindi verb that ends a statement. */
const ENDS_STATEMENT = /^(?:है|करके|आएंगे|मिलेंगे|पडेंगे|भरेगी|पाएगी|होंगे|जाएंगे|लगेंगे|कटेंगे)$/;
const JOINS = /^(?:and|which|और|तो|पर|फिर)$/;

function match(topic: Topic["kind"], tokens: readonly string[]): Statement | null {
  // "है ना" is "isn't it".
  const clause = tokens.filter((token) => token !== "तो").join(" ").replace(/ है (?:ना|na)$/, " है");
  const found = KNOWN[topic].find(({ pattern }) => pattern.test(clause));
  if (!found) return null;
  const indexes = (letter: string) => tokens.filter((t) => t.startsWith(letter) && /^.\d+$/.test(t)).map((t) => Number(t.slice(1)));
  return { role: found.role, amounts: indexes("#"), counts: indexes("N"), clause };
}

/** No statement is this long, so a longer clause is unknown without trying every way to cut it. */
const MAX_CLAUSE = 40;

/** The statements in a clause, or null when any part of it is unknown. */
export function understand(topic: Topic["kind"], clause: readonly string[]): Statement[] | null {
  if (clause.length > MAX_CLAUSE) return null;
  const known = new Map<number, Statement[] | null>();
  const from = (start: number): Statement[] | null => {
    if (!known.has(start)) known.set(start, read(start));
    return known.get(start)!;
  };
  const read = (start: number): Statement[] | null => {
    const rest = clause.slice(start);
    const whole = match(topic, rest);
    // After another statement with no pause, "no" may deny that statement: "3,600 कम पड़ेंगे नहीं".
    if (whole) return start > 0 && rest.length === 1 && (whole.role === "no" || whole.role === "yes") ? null : [whole];
    const opensWithAnswer = start === 0 && /^(?:yes|no|नहीं)$/.test(clause[0]!);
    for (let i = start + 1; i < clause.length; i++) {
      const joins = JOINS.test(clause[i]!);
      if (!joins && !(i === 1 && opensWithAnswer) && !ENDS_STATEMENT.test(clause[i - 1]!)) continue;
      const left = match(topic, clause.slice(start, i));
      const next = left && i + (joins ? 1 : 0) < clause.length ? from(joins ? i + 1 : i) : null;
      if (left && next) return [left, ...next];
    }
    return null;
  };
  return from(0);
}

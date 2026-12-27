// The statements code understands, for each question. This is a list of what may be said, not of what may not:
// a clause that matches nothing here is unknown, and an answer with an unknown clause never passes.
//
// A row is [role, cores, extras]. A clause has that role when removing the extras, wherever they stand, leaves
// exactly one core. So an extra must change nothing about the core beside it: never add a word that denies, limits,
// multiplies, gives back or names another person.
//
// In a pattern, "#" is a rupee amount, "N" is a count and "P" is a share other than a half. Words are in the canonical
// spelling of ./words.
import type { Topic } from "../types";
import * as en from "./loan-en";
import * as hi from "./loan-hi";
import * as mr from "./loan-mr";

export type Role =
  | "amount" // the amount as an answer: "1,000", "I will pay 6,750"
  | "disbursed" // principal, optional deduction, then amount reaching the account
  | "short" | "arrives" | "cut" | "fee" | "needed" | "loan" | "denied" // the course fee's amounts
  | "each" // 500 for one instalment, 1,500 for one month
  | "dues" // regular instalments are still owed, separate from the following charge
  | "full" // the fee for all the months that are left
  | "half" // the amount is half of the one before
  | "halfOfThat" // half of the months or the fee just named
  | "sum" // working, recalculated by `addSum` in ./judge
  | "share" // "3% of 10,000 is 300", recalculated by `addShare`
  | "rate" // "3 rupees for every 100"
  | "part" // 3,600 for the months, 500 for joining
  | "yes" | "no" | "reason" | "feeReference" | "shortReference" | "totalReference" | "context";

export interface Statement {
  readonly role: Role;
  /** Indexes into the text's amounts and counts. */
  readonly amounts: readonly number[];
  readonly counts: readonly number[];
  readonly percents: readonly number[];
  readonly clause: string;
  /** The clause without its extras. */
  readonly core: string;
}

export type Row = readonly [role: Role, cores: readonly string[], extras?: readonly string[]];

const any = (...options: string[]): string => `(?:${options.join("|")})`;

// ---- Any question ----

const T = any("#", "N(?: (?:months|instalments))?", "half");
const OP = any("on top of", "plus", "minus", "x", "times", "into", "गुना", "and(?: again)?", "और", "of");
const EQUALS = any("=", "is", "means", "equals", "make", "that make", "that is", "है", "होंगे", "हो जाएंगे");
/** "3,600 और 500 मिलाकर 4,100" */
const COMES_TO = any(EQUALS, "मिलाकर(?: total)?");
const COMMON: Row[] = [
  ["yes", ["yes(?: yes)*"]],
  ["context", ["(?:it is |that is )?simple(?: (?:math|maths|calculation|sum))?", "that is it", "that is all", "that is", "see", "look", "listen", "(?:that|it|वो) is rule", "नियम (?:(?:वो|ऐसा|असाच) )?है", "सिंपल है", "साधा है", "(?:साधं|साधा|साधी|एवढेच|एवढंच|इतना) (?:गणित|हिसाब) है", "हिसाब है"]],
  ["no", ["(?:(?:बिल्कुल|बिलकुल|एकदम|bilkul) )?(?:no|नहीं)(?: (?:no|नहीं))*", "i do not think", "of course not", "no way", "not really", "not at all"], ["still", "अभी भी", "अब भी"]],
  ["sum", [`# N times(?: ${EQUALS} #)?`, "it is half of #", `N times of #(?: ${EQUALS} #)?`, `# का N गुना(?: ${EQUALS} #)?`, `(?:# (?:times|x|into|गुना) N|N times #) (?:plus|and|और) #(?: ${EQUALS} #)?`, `(?:(?:it |that |this )?(?:is|will be|would be) )?${T} ${OP} ${T}(?: ${OP} ${T})*(?: ${COMES_TO} #)?`, "N times # मिलाकर # (?:है|होंगे)", "# में से # (?:घटाओ|घटाया|घटाएं|minus)", "(?:subtract|take away) # from #", "# का half"], ["total", "extra", "in total", "altogether", "in all", "another(?= #)"]],
];

const NOW = ["even with (?:this )?loan", "still", "now", "this times", "even now", "(?:अभी|अब|फिर) भी", "अब", "अभी", "(?:इस|is) times"];
const TOTAL = ["total of", "total", "in total", "in all", "altogether", "all together", "overall", "मिलाकर"];
const MORE = ["more", "extra", "और", "ऊपर से"];
// "आपको 1,000 देने पड़ेंगे" is a general "you". "आपको मुझे 1,000 देने पड़ेंगे" pays the speaker.
const TO_ME = ["मुझे", "हमें", "मेरे", "हमको", "(?:आपको|तुम्हें)(?!(?: \\S+)* (?:मुझे|हमें|हमको))"];
const I_HINDI = "(?:मैं|हम)";
const BE = "(?:(?:am|is|are|(?:(?:will|would) )?(?:be|fall|remaining)) )?";
const WILL = "(?:(?:will|would) )?";
const MUST = "(?:will |would )?(?:have to|need to|must|should)";
const LENDER = any("they", "(?:those )?people", "bank", "company", "lender", "loan company", "gym", "वो(?: लोग)?", "bank वाले", "company (?:वाले|people)");
const HINDI_PAY = "(?:देने|भरने|(?:का )?payments करने) (?:होंगे|पडेंगे|होते|है)(?: है)?";
const PAYER = any(`(?:i |we |you )?(?:${MUST} )(?:pay|give|budget|put aside|set aside|spend|shell out|cough up|fork out)(?: them| gym| bank)?`, `(?:(?:i|we|you) )?${WILL}(?:be |end up )?(?:pay|owe|shell out|cough up|fork out)(?: them| gym| bank)?`);
const MUST_BE_PAID = "(?:will |would )?(?:have to|need to|must|should) be (?:paid|given)";
/** After an amount or a charge: "लगेंगे", "will have to be paid". */
const DUE = any("(?:(?:is|are|will be|would be) )?(?:due|payable)", "(?:का charge )?लगेंगे(?: है)?", HINDI_PAY, "है", "था", "हुए", "होंगे(?: है)?", "होते है", "हो जाएंगे", "लग जाएंगे(?: है)?", "(?:will|would) be (?:charged|added|there|applied|paid)", "(?:is|are) (?:charged|added)", "will apply", "will be", "जुडेंगे", "पडेंगे(?: है)?", "बन जाएंगे", MUST_BE_PAID);
const CHARGE = any("charge", "fee", "penalty", "cost");
/** "The early exit fee", "the total late charge". */
const CHARGE_NAME = `(?:(?:late payments|late|early|exit|cancellation|leave|extra|total) )*${CHARGE}`;
const VERB = "(?:is(?: come to)?|was|=|becomes?|became|(?:(?:will|would) )?(?:be|come to|add up to|amounts to|cost(?: me)?|means|make(?: it)?))";
const IT_IS = `(?:(?:my )?(?:it|that|this|which|answer|amount|total|वो|${CHARGE_NAME}) )?${VERB}`;
const I_AM_CHARGED = "(?:i|we|you) (?:am|are|get|will be|would be|will get|would get) charged";
const THEY_CHARGE = `${LENDER} ${WILL}(?:charge|add|take)(?: me)?`;
const HINDI_TAKE = any("लेंगे(?: है)?", "(?:ले|काट) लेंगे(?: है)?", "लगाएंगे(?: है)?", "काटेंगे(?: है)?");
const SAY_AMOUNT = [
  `(?:${IT_IS} )?#`, `# ${DUE}`, `${PAYER} (?:${CHARGE} of )?#(?: ${CHARGE})?`, `${THEY_CHARGE} #`, `${I_AM_CHARGED} #`,
  `(?:${IT_IS} )?${CHARGE_NAME}(?: of)? #(?: ${DUE})?`, `(?:${IT_IS} )?# (?:का )?${CHARGE}(?: ${DUE})?`,
  // "1,500 rupees I have to pay"
  `# (?:(?:i|we) )?${MUST} (?:pay|give)`,
  "(?:i|we) (?:am|are|will be|would be) out #", `(?:(?:that|it|this) )?${WILL}bring ${CHARGE_NAME}(?: up)? to #`,
  `there (?:is|will be|would be) ${CHARGE_NAME} of #`,
  // "मैं 1,000 दूँगा". "वो 1,000 देंगे" is money from someone else.
  `(?:${I_HINDI} )?# (?:का ${CHARGE} )?दूंगा`, `${I_HINDI} # (?:देंगे|भरेगी)`, `${LENDER} # ${HINDI_TAKE}`,
];

// ---- Late charge ----

const PAYMENTS = "(?:due )?(?:instalments|months|times|payments|mistakes|of them|ones)";
const LATE = "(?:late(?: से)?|miss)";
const MISSED = `(?:miss हुए N instalments|N miss हुए instalments|N(?: ${LATE})*(?: ${PAYMENTS})?(?: (?:are |were |i )?${LATE}(?: (?:किया|किए|kiya|kiye|हुए|हो जाएंगे|का|का है|करने))?)?)`;
const EACH = any(
  `(?:for |on |if )?one ${LATE}(?: (?:instalments|payments|times))?`,
  "(?:for |on |per |in )?(?:each|हर)(?: (?:one|एक|miss|late|हुए))*(?: (?:instalments|times|payments|mistake))?(?: (?:(?:i |we |you )?miss|late(?: हुए)?))?(?: (?:का|पर|में))?",
  `each times (?:it|instalments|(?:due )?payments|deadline) (?:is|are) (?:${LATE}|crossed|passed|over)`,
  `(?:for |on )?each of (?:(?:those|these|my) )?N(?: ${LATE})*(?: ${PAYMENTS})?`, `per (?:${LATE} )*${PAYMENTS}(?: का)?`, `per ${LATE}`, "(?:for|on) one", "for (?:first|second|third)(?: one| instalments)?",
);
/** "For the first", "दूसरी बार": ./judge checks that there were that many. */
const NTH = `(?:(?:for|on) )?(?:first|second|third|पहली|दूसरी|तीसरी)(?: (?:one|times|instalments|payments|miss))*(?: (?:का|पर|में))?`;
const BOTH = `(?:for |(?:for |on |if i |when i )?miss )?(?:both|दोनों|तीनों|all N)(?: (?:of them|instalments|payments|together|${LATE}|हुए|होने|पर|का|लिए))*`;
const LATE_CHARGE: Row[] = [
  ["each", ["एक miss #", `एक (?:और )?(?:instalments )?miss # (?:और )?${DUE}`]],
  ["amount", ["N miss #"]],
  ["amount", [...SAY_AMOUNT, `(?:miss )?${MISSED} ${VERB} #(?: ${CHARGE})?`, `N (?:late )*${CHARGE} ${VERB}(?: it)? #`, "N instalments # का", "N(?: (?:times|instalments))? (?:में|का) (?:हो जाएंगे|हुए|होंगे) #", "# (?:चले )?जाएंगे", "# जाना है", "(?:total )?# extra will (?:go|be cut)",
    // "1,000 will be cut" alone could be money cut from the loan, so it has to say what for.
    `# will (?:go|be cut) (?:as|for|in) (?:late )?${CHARGE}`, `# will (?:go|be cut) (?:for|on|if) ${MISSED}`, `(?:for|on|if) ${MISSED} # will (?:go|be cut)`, `${CHARGE_NAME}(?: of)? # ${WILL}(?:come|apply|happen)`, `# ${CHARGE} ${WILL}(?:come|apply|happen)`, `there (?:is|will be|would be) #(?: ${CHARGE_NAME})?`, "(?:total )?# (?:extra )?(?:(?:is|are|will be|would be) )?needed", `it ${WILL}(?:take|need) #`, `it ${WILL}be necessary to (?:pay|give) #`, `# (?:का )?payments(?: ${DUE})?`, `${CHARGE} (?:होंगे|लगेंगे|है) #(?: का)?`, `late का ${CHARGE} #(?: ${DUE})?`, `(?:total )?(?:# extra(?: ${CHARGE})?|extra #|# (?:का )?${CHARGE}|${CHARGE_NAME} #) (?:आएंगे|भरेगी)`, `payments (?:(?:is|of|will be) )?#(?: ${DUE})?`, "# (?:is |are )?what (?:i|we|you) (?:will )?(?:have to |need to |must )?(?:pay|owe)", "# का बोझ (?:आएंगे|पडेंगे|होंगे)", "# (?:कटेंगे|कट जाएंगे)(?: है)?",
    `(?:(?:amount|पैसे|${CHARGE_NAME}|total|what)(?: (?:that|which))? )?(?:i|we|you) (?:(?:will|would) )?(?:have to |need to |must |end up )?(?:pay|owe)(?: for (?:miss )?${MISSED})? (?:is|will be|come to) #`], [
    "on top of what i (?:already )?(?:owe|pay)(?: already| anyway)?", "another(?= #)", "(?:जितने |जो )?(?:loan|instalments) (?:का )?remaining है(?: उनका| वो)? (?:ऊपर से|अलग से)", "उनका अलावा", `${CHARGE} का बात (?:कर रहे है|करूं|करें|करे|है)`, `(?:to cover|for) (?:that|those|it)(?: ${CHARGE})?(?! N)`, "पूरे(?= #)", "apart from (?:my )?instalments",
    "N का(?= total)", "ऐसा(?= #)",
    `(?:दोनों|तीनों|N instalments) का ${CHARGE}(?: जोड लें)?`, "(?:दोनों|तीनों) का",
    `(?:for|with|on) (?:those|these|my|all) (?:${LATE} )*${MISSED}`, `with ${MISSED}`, "N पर", "N times instalments miss(?: हुए| हो जाएंगे)?", "उनका(?= मिलाकर)", "बिल्कुल", "is rule",
    "मेरे जेब से", "अपनी जेब से", "(?:from|out of) my (?:own )?जेब",
    "(?:on top of|apart from|along with|without|not counting|plus) (?:my |both |N |two )?(?:normal |usual |regular )?instalments(?: also)?(?: (?:which |that )?i still have to pay)?",
    "(?:more|extra) than (?:my )?(?:normal|usual|regular) instalments",
    ...NOW, ...TOTAL, ...MORE, ...TO_ME, "ज्यादा", "on top of (?:it|that|this)", "separate(?:ly)?", "अलग से", "to (?:bank|them|company)",
    `(?:(?:for|on|if|when) (?:(?:i|we|you) )?(?:miss |being late )?|(?:(?:i|we|you) )?miss )(?:my )?${MISSED}`,
    // Match the whole "दो बार की देरी पर" before the shorter "दो बार की".
    "N times का late पर", `${MISSED} (?:(?:होने|करने) )?(?:का|पर|में|होंगे)(?: लिए)?`, `N (?:${LATE} )*(?:instalments|payments|of them)(?: miss)?`, `N ${CHARGE} (?:का|पर|में|से)`,
    BOTH,
    `(?:as|in) (?:(?:late payments|late|extra|total) )*${CHARGE}`, "late",
  ]],
  // "500 twice". The total is still to come.
  ["sum", [`(?:${any(PAYER, I_AM_CHARGED, THEY_CHARGE)} )?# (?:(?:का|वाला|वाली) )?(?:${CHARGE} )?N times(?: ${DUE})?`, `N times # ${DUE}`, `N times (?:का )?# मिलाकर #(?: ${DUE})?`], ["extra", "total"]],
  ["sum", ["# और # मिलाकर #(?: (?:लगेंगे|होंगे|है))?"], ["ऊपर से", "extra", `${MISSED}`]],
  ["sum", [`(?:add )?# (?:added )?N times ${EQUALS} #`, `N times # added ${EQUALS} #`]],
  ["each", [
    `(?:(?:it|that|this|which) (?:is|means) |${PAYER} |${I_AM_CHARGED} |${THEY_CHARGE} )?(?:${CHARGE_NAME} of )?# (?:${CHARGE} )?(?:(?:is|${DUE}) )?${EACH}(?: ${DUE}| का हिसाब से)?(?: is rule)?`, `(?:for |on )?${MISSED} (?:(?:at|x|into) )?# each`, "at # each", "हर # (?:का )?हिसाब से", `${EACH} #(?: का ${CHARGE})? (?:मिलाकर|कटेंगे(?: है)?|कट जाएंगे(?: है)?|करून)`,
    `${EACH} (?:it is |is |cost |have |add |carry |means |bring |cost me |${LENDER} ${WILL}(?:charge|add|take) )?(?:${CHARGE} of )?#(?: का(?: ${CHARGE})?)?(?: ${DUE}| करके)?`, `(?:${LENDER} )?${EACH} # ${HINDI_TAKE}`, `${CHARGE_NAME} of # ${EACH}`, `${NTH} (?:${VERB} )?#(?: ${DUE})?`, `N ${CHARGE} of #`, "# का हिसाब (?:से|होंगे|है)", `N times हर #(?: ${DUE})?`, "at (?:rate of )?#(?: each)?",
  ], [...NOW, "(?:(?:on|for) )?(?:both|दोनों)(?: instalments)?(?: पर)?", "extra", "late", CHARGE, `${MISSED} (?:(?:होने|करने) )?(?:का|पर|में)`, "उनका(?= (?:extra )?हर)"]],
  ["denied", ["(?:(?:it|that) )?(?:(?:is|will be) )?not #", "# नहीं"]],
  ["dues", [`(?:N )?instalments (?:${HINDI_PAY}|${MUST_BE_PAID}(?: anyway)?)`], ["still"]],
  ["context", [
    // "और कुछ नहीं": nothing else. "कुछ नहीं" alone is nothing at all.
    "और कुछ नहीं", "miss instalments N(?: है)?", "it is N instalments", `(?:${CHARGE_NAME} )?N times (?:लगेंगे|हुए)`, "N charge", BOTH, "apart from (?:my )?instalments(?: themselves)?", `(?:(?:if|when) )?both(?: (?:of them|instalments|payments|times))? (?:are|were) ${LATE}`, `(?:if|when) (?:(?:there|i|we|you|they|it|this|that|instalments|payments) )?(?:(?:am|are|is|was|were|get) )?${LATE}(?: it| them)? (?:N times|both times|(?:by|of|in|for|on) N (?:times|instalments|payments))`, "(?:if|when) N instalments pass(?:ed)?", "for N instalments together", `of N(?: ${LATE})*(?: ${PAYMENTS})?`, "N times instalments miss(?: हुए| हो जाएंगे)?", "(?:(?:if|when|अगर) )?(?:(?:i|we|you) )?(?:miss instalments|instalments miss)", `(?:(?:if|when|on|for|there are|i|we|you|my|अगर|मैंने|मैं|हम|मेरे) )*${MISSED}(?: (?:का|है|total))?`, `(?:(?:if|when|on|for) )?(?:i |we |you )?miss ${MISSED}`,
    "that is lot(?: for me)?", ...TOTAL, "(?:apart from|without|not counting) (?:my |two )?instalments", "(?:my |two )?instalments are separate", "instalments भरने है(?: है)?(?: अलग से)?",
    "i (?:owe|have to pay) (?:my |two )?instalments", "instalments (?:which )?i have to pay",
  ], ["still"]],
];

// ---- Gym exit fee ----

/** "The remaining fee", after which half of it may follow. */
const REST = "remaining(?: हुए)?";
const MONEY = "(?:it is )?(?:(?:full|whole|total|membership|gym|their) )?(?:fee|पैसे|amount|payments)";
const LEFT = "(?:(?:that |which |as )?i (?:still )?have |(?:that|which|as) (?:(?:is|are|still) )*)?remaining(?: हुए)?(?: है)?";
/** The months that are left, or the fees for them. */
const REMAINING = any(
  `(?:(?:all|जो|जितने|as many|however many|whatever|that|those) )*(?:N )?(?:remaining )(?:हुए )?(?:पूरे )?(?:N )?months(?: है)?`,
  `(?:(?:all|जो|जितने|as many|however many|whatever) )*(?:N )?months(?: ${LEFT})`,
  "(?:as many|however many|whatever) months are remaining",
  "(?:all )?N months",
);
const HALF_OF_REMAINING = any(
  `half(?: of)?(?: ${MONEY})?(?: (?:of|for|on))? ${REMAINING}(?: ${MONEY})?`,
  `half(?: of)? ${MONEY}(?: of| for)? months remaining`,
  `half(?: of)? (?:(?:what|whatever)(?: months)? (?:is|are) remaining|(?:${MONEY} )?remaining(?: ${MONEY})?(?= is| =|$)|${MONEY} that (?:is|are) remaining|(?:${MONEY} (?:of |for )?)?rest(?: of (?:months|fee))?)`,
  `half of months remaining fee`,
  `half(?: of)? remaining ${MONEY}(?= #)`, `${REST} ${MONEY}(?: का)? half(?: (?:${MONEY}|हिस्सा))?`, `half(?: ${MONEY})? (?:लगेंगे|${HINDI_PAY}) ${REMAINING} का`,
  `${REMAINING}(?: (?:का|उनका|उतना का))?(?: ${MONEY})?(?: का)? half(?: (?:${MONEY}|हिस्सा))?`,
);
const LEAVING = any("(?:(?:gym|membership) )?(?:छोडने|cancel करने) (?:पर|का(?: लिए)?)", "(?:(?:(?:if|when|before) )?i (?:am )?|before |to |for |on )?(?:leave|cancel|stop|quit)(?: (?:early|now|gym|membership|in middle|in between))*(?: after N months)?", "(?:if )?(?:i )?remaining after N months", "after N months", "early",   "(?:N months बाद )?(?:(?:बीच में|early) )*(?:छोडने पर|छोडा)", "for (?:early )?cancellation", "N months बाद");
const DUES = [PAYER, `${LENDER} ${WILL}(?:take|charge)(?: me)?`, "will be charged", HINDI_PAY, MUST_BE_PAID, "लगेंगे", "to (?:them|gym)", ...NOW, ...TO_ME, ...MORE, LEAVING, `(?:as|in) ${CHARGE}`];
/** After an amount that ends a sum. */
const THAT_IS = "(?: (?:होंगे है|है|होंगे|हुए|आएंगे|होते है))?";
/** "Nine months of 1,500 is 13,500", "1,200 for three months plus 500 is 4,100". */
const MONTHS_SUM: Row = ["sum", [
  `N months (?:का |of |for |at )?#(?: का हिसाब से(?: ${EQUALS})?| ${EQUALS}) #`, `# (?:for|का) N months ${EQUALS} #`,
  `(?:N months (?:का |of |for |at )?#|# (?:for|का) N months) ${any("plus", "and", "और")} #(?: ${COMES_TO} #)?`,
], TOTAL];
const EXIT_FEE: Row[] = [
  MONTHS_SUM,
  ["half", [
    `half(?: of (?:it|that|this|them))?(?: ${MONEY})?(?: ${VERB})? #${THAT_IS}`,
    `उनका (?:${MONEY} का )?half(?: ${MONEY})?(?: है)? #${THAT_IS}`,
    "half(?: of)? # (?:is|=|make) #", `(?:${REST} )?(?:${MONEY} )?# में से half #${THAT_IS}`, `${REST} half ${MONEY}(?: ${VERB})? #${THAT_IS}`, `# का half #${THAT_IS}`, `${HALF_OF_REMAINING}(?: ${VERB})? #${THAT_IS}`,
  ], DUES],
  ["halfOfThat", [`(?:of |out of )?${REST} (?:${MONEY} )?# half`, `(?:${REST} )?(?:${MONEY} )?# में से half`, `half(?: of)?(?: ${MONEY})?(?: (?:of|for))? (?:it|that|them|those)(?: months)?(?: ${MONEY})?`, `उनका (?:${MONEY} का )?half(?: ${MONEY})?(?: है)?`, `half(?: ${MONEY})?`], DUES],
  ["reason", [`(?:(?:(?:it|that) )?is )?${HALF_OF_REMAINING}(?: है)?`, `N months (?:(?:is|are) )?remaining(?: है)? (?:and|और) half(?: ${MONEY})?`], DUES],
  ["each", [`# ${any("for each", "each", "per", "हर")} months?`, "हर months?(?: का)? #(?: है)?", "each months?(?: is)? #", "# का हिसाब से", "at #(?: that is #)?", "monthly fee is #"], ["more", "remaining"]],
  ["full", [`(?:for )?${REMAINING}(?: ${LEFT})?(?: का)?(?: ${MONEY})?(?: (?:is|=|means|make|cost|come to))? #(?: (?:है|होंगे|हुए|होते है|हो जाएंगे))?`, `(?:their|उनका|full|total) ${MONEY}(?: (?:is|come to|will be))? #(?: (?:है|हुए|होंगे))?`]],
  ["amount", [...SAY_AMOUNT, `${LEAVING} ${VERB} #`], [
    ...NOW, ...TOTAL, ...MORE, ...TO_ME, LEAVING, `(?:for|in) ${REMAINING}(?: ${LEFT})?`, `${REMAINING} का(?: लिए)?`, "(?:for|in) remaining (?:term|period|time|contract)", `as (?:cancellation |exit )?${CHARGE}`, "to (?:them|gym)",
  ]],
  ["no", ["(?:(?:i|we) )?(?:pay |owe )?nothing(?: to pay)?", "nothing (?:need|has|have) to be (?:paid|given)", "कुछ (?:भी )?नहीं(?: (?:देने|लगेंगे))?(?: (?:है|होंगे|पडेंगे))?", `no ${CHARGE}`], ["more"]],
  ["yes", [`${PAYER}(?: that(?: much)?)?`, HINDI_PAY, MUST_BE_PAID, "(?:it is )?not free"], [...NOW, ...TO_ME, ...MORE, LEAVING, CHARGE]],
  ["context", [`(?:there are |${LENDER} (?:count|see) )?${REMAINING}(?: means)?`, "(?:N )?months (?:is|are) (?:still )?remaining", "N (?:(?:is|are) )?(?:still )?remaining(?: है)?", "no refund", "(?:it is |contract is (?:of |for )?)?N months(?: का)? contract(?: है)?", "contract is (?:of |for )?N months", "i (?:have )?used (?:for )?N(?: months)?", LEAVING], [LEAVING, ...NOW]],
];

// ---- Any other money the person pays, for questions built in the portal ----

const ONCE = `(?:joining|start|once)(?: ${CHARGE})?(?: (?:का|is|of|=))?`;
const PLAIN: Row[] = [
  ["amount", [...SAY_AMOUNT, "(?:i|we) (?:(?:will|would) )?have paid #(?: by)?", `(?:${I_HINDI} )?# (?:दिए|दे चुका)(?: (?:होंगे|होऊंगा|होऊंगी|है|हूं))?`], [
    ...TOTAL, ...TO_ME, "extra", "in N months", "N months में", `(?:(?:as|for) )?transfer(?: ${CHARGE})?(?: का(?: लिए)?)?`, `(?:with|including) (?:(?:joining|start|N times) )*${CHARGE}`, `(?:joining )?${CHARGE} (?:का साथ|मिलाकर)`, "पूरे पैसे",
  ]],
  MONTHS_SUM,
  // The parts of a total. ./judge checks each against its own figure.
  ["part", [
    ...[`N months (?:(?:का|of|for|is|=|means|cost) )?#`, `# (?:for|in|का) N months`, "# N months का", `${ONCE} #`].map((part) => `${part}(?: मिलाकर(?: total)? #)?(?: ${DUE})?`),
    "# (?:(?:for each|each|per|हर) )?months? for N months", "हर months?(?: का)? #(?: का हिसाब से)?", "# (?:for each|each|per|हर) months?", "months? का # का हिसाब से",
    `# (?:(?:for|to|at|as) )?(?:joining|join|start|once)(?: ${CHARGE})?`,
  ]],
  ["context", [`(?:transfer )?${CHARGE}`]],
];
/** What a share is taken of, in words: the fees for the months that are left. */
const SHARED = any(`P (?:of|का) (?:${MONEY} (?:(?:of|for) )?)?${REMAINING}(?: ${MONEY})?`, `${REMAINING} का (?:${MONEY} का )?P`, "P of (?:it|that|them|those)", "उनका P");
const SHARE: Row[] = [
  ["share", [
    `(?:(?:it|that) is )?P (?:of|का) (?:remaining )?(?:${MONEY} )?#(?: ${VERB})?(?: #${THAT_IS})?`, `# का P(?: (?:है|${VERB}))?(?: #${THAT_IS})?`,
    `(?:(?:it|that) is )?${SHARED}(?: ${VERB})?(?: #${THAT_IS})?`,
  ], [...TOTAL, ...DUES]],
  ["rate", [`(?:#|N) (?:(?:for|on) each|per) #`, `(?:हर )?# पर (?:#|N)(?: का हिसाब से(?: #${THAT_IS})?)?`, `(?:हर )?सैकडा #(?: का हिसाब से(?: #${THAT_IS})?)?`]],
];

// ---- Course fee ----

const EARLY = any(
  "before payments",
  "before (?:they |bank |company )?(?:give|send|pay)(?: me)?(?: loan)?(?: it| पैसे)?(?: to me)?", "first", "beforehand", "before", "already", "in advance", "upfront", "at (?:start|beginning)",
  "(?:from|out of) (?:it|that|loan(?: amount| itself| पैसे)?)", "पहले", "loan (?:में )?से", "straight away", "right away", "immediately", "off top", "(?:उसमें|इसमें) से", "शुरू में", "loan का(?= # में से)",
);
const FEE = "(?:fee|charge)";
const IN_HAND = any("(?:मुझ|हम) तक", "(?:to )?us", "with me", "(?:in|into|to|for) (?:my )?(?:own )?(?:bank account|bank|account|hand)", "to me", "me", "(?:my bank|my|bank) account(?! में)", "(?:मेरे |अपनी )?(?:bank )?(?:account|हाथ|bank) में", "मेरे पास", "मुझे", "आपको", "to you", "your (?:bank )?account", "हमें", "मेरे");
const MY_OWN = any("out of my (?:own )?जेब", "from your (?:own(?: (?:side|पैसे|savings))?|side|savings)", "from my (?:own(?: (?:जेब|side|पैसे|savings|end))?|जेब|side|पैसे|savings|end)", "(?:by )?myself", "on my own", "from somewhere(?: else)?", "अपनी (?:जेब|पास|तरफ) से", "खुद से", "खुद", "from home", "घर से", "कहीं(?: और)? से");
const FOR_FEE = any("(?:for|of|from|to pay|to cover|to complete) (?:full |whole )?(?:it|course(?: fee)?|fee)", "for me", "(?:(?:course का )?(?:पूरे )?fee )?(?:भरने|देने) का लिए", "(?:course(?:(?: का)? fee)?|fee) का लिए");
/** "Short for the bill of 80,000": ./judge checks that this is what the course needs. */
const NEEDED = "(?:full |whole )?(?:(?:course )?(?:fee|bill) (?:of )?)?#(?: (?:course )?(?:fee|bill))?";
const FOR_NEEDED = `for ${NEEDED}`;
const THEY_CUT = `(?:${LENDER} (?:(?:will|would|are|is) )?${any("cut", "take(?: out)?")}|(?:will |would )?cut)`;
const IS_CUT = "(?:(?:is|are|was|were|get|got|will get|will be) )?(?:cut|taken)(?: out)?";
const HINDI_CUT = any("कटेंगे(?: है)?", "कट (?:जाएंगे|रहे)(?: है)?", "(?:काट|रख|ले) (?:लेंगे|रहे|लिए|लिया|ली)(?: है| वो)?", "cut (?:हो जाएंगे|होंगे|हो रहे)(?: है)?", "काटेंगे(?: है| वो)?", "कटकर जाएंगे", "कट का (?:आएंगे|मिलेंगे)", "निकल (?:जाएंगे|रहे)(?: है)?", "minus (?:हो जाएंगे|होंगे)(?: है)?");
const AFTER_FEE = any(`after (?:${LENDER} )(?:cut|take)(?: out)? (?:processing )?${FEE}`, `after (?:processing )?${FEE} (?:come|go) out`, "cut का बाद", `after (?:cut )?(?:processing )?(?:${FEE}|that|it|cut)(?: (?:is )?cut)?(?: from loan)?`, `(?:loan से |bank |company |वो )?(?:(?:processing )?${FEE} )?(?:कटने (?:का बाद|पर|से)|कटकर|(?:cut|कट|काट) (?:का|कर|करके))`);
const TAKEN = any("कटकर", "(?:cut|कट) होकर", "(?:cut|कट|काट) (?:का|कर|करके)", "घटाकर", "minus करके", "(?:कटने|घटाने) (?:का बाद|पर|से)");
/** "After 3,600 is cut": ./judge checks that this is the fee. */
const AFTER_CUT = any(
  `after (?:${LENDER} )?(?:cut|take|taken)(?: out)? (?:(?:processing )?${FEE} (?:of )?)?#(?: (?:processing )?${FEE})?`,
  `after (?:(?:processing )?${FEE} (?:of )?)?#(?: (?:processing )?${FEE})? ${IS_CUT}`, `after # (?:processing )?(?:${FEE}|cut)`, `after (?:processing )?${FEE} of #`,
  `# (?:का )?(?:(?:processing )?${FEE} |processing (?:में |का )?)?${TAKEN}`,
);
/** "3,600 more": it does not say more than what. */
/** "The loan alone", "by itself". */
const ALONE = ["alone", "by itself", "on its own", "अकेले", "अकेला"];
const EXTRA = any("another", "other", "extra", "more", "remaining");
const ABOUT_CUT = [EARLY, "that(?= #)", `(?:as|for|in|towards) (?:(?:it is|their|processing) )*${FEE}`, "for processing", "processing", "that(?= (?:processing )?fee)", "as(?= (?:#|they|bank|company|processing|fee))", "their", "some", "it is", "see", "अपनी", "(?:out of|from) (?:full |whole )?#", "# का loan (?:में )?से", "remaining", "जो", "(?:loan का )?# में से", `(?:processing )?${FEE} का नाम पर`, "जो", "(?:they|you) (?:said|say)", "it says", "with (?:itself|themselves)"];
const FULL_MONEY = any("(?:full|whole|all)(?: of it)?(?: (?:amount|पैसे|loan|loan amount))?", "पूरे(?: पैसे)?");
const COVER = any("cover", "covered", "paid", "enough", "sufficient", "complete", "possible");
const COURSE = any("everything", "(?:full |whole )?(?:course )?fee", "course", "full amount", "it", "all", "fully", "full");
/** "Due to the processing fee". "Because" is already gone, so only "of" is left of "because of". */
const DUE_TO_FEE = `(?:(?:due to|of) (?:their )?(?:processing )?${FEE}|(?:processing )?${FEE} का (?:वजह से|कारण|चलते))`;
/** "The amount I will get", "what reaches my bank". */
const WHAT_ARRIVES = any(`(?:amount|पैसे|what)(?: (?:that|which))? (?:i|we) ${WILL}(?:get|receive)`, `(?:loan )?amount (?:that|which) ${WILL}come`, `(?:amount|पैसे|what)(?: (?:that|which))? ${WILL}reach (?:me|my (?:bank )?account|my bank)`, "(?:amount|पैसे) credited", "(?:final|actual|net) amount(?: (?:i |we |you )?(?:get|receive|credited))?", "(?:amount|पैसे) (?:i |we |you )?(?:get|receive)", "(?:amount |पैसे |what (?:i|we) (?:get|have) )?in hand", `(?:loan )?amount ${AFTER_FEE}`, `(?:amount|पैसे|what)(?: (?:that|which))? ${WILL}(?:come|reach)(?: (?:to )?(?:me|us))?`);
const LOAN = any("it", "that", "this", "which", "loan", "पैसे", "amount", "loan (?:पैसे|amount)", "they", "that much", "this much");
const THE_FEE = "(?:full |whole )?(?:course )?fee";
const SHORT = any("short", "shortage", "gap", "shortfall");
const IT = "(?:(?:i|we|you|it|that|this|there|loan|(?:loan )?amount|पैसे) )?";
const ADD = any("add", "put", "arrange", "find", "bring", "manage");
const HINDI_ADD = any("जोडने", "डालने", "लगाने", "मिलाने", "लाने", "जुटाने");
const ADDED = any("added", "arranged", "brought", "found", "managed");
const HINDI_FALL = any("मिलेंगे", "पडेंगे", "पड जाएंगे", "पड रहे", "होंगे", "हो जाएंगे", "आएंगे", "रहेंगे", "रह जाएंगे", "है");
const IF = "(?:if|when|अगर)";
const COURSE_FEE: Row[] = [
  ["short", [
    `${IT}(?:${BE}|${WILL}get )(?:${SHORT}(?: by| of)?|less by) #`, `(?:i|we) ${WILL}(?:get|receive) # (?:${SHORT}|less)`, `${any(SHORT, "difference")} (?:of |${BE})#`, `${IT}${BE}# ${BE}(?:${SHORT}|less|miss|lacking)`, "minus #", `# less ${WILL}(?:be )?(?:come|receive)`, `# (?:more |extra )?${MUST} be (?:${ADD}|${ADDED}|(?:paid|given) (?:more|extra|${MY_OWN}))(?: in)?`,
    `(?:i|we|you) ${WILL}need ${EXTRA} #`, `(?:i|we|you) ${WILL}need # (?:more|extra)`, `# (?:more|extra) ${BE}(?:needed|required)`,
    `(?:i|we) ${MUST} ${ADD}(?: in)? (?:${EXTRA} )?#(?: more| extra)?`,
    `(?:i|we) ${MUST} (?:pay|give) (?:# (?:more|extra|${MY_OWN})|${EXTRA} #)(?: ${FOR_FEE})?`,
    `# ${BE}pending`, `leave (?:me |us |you )?(?:with )?${SHORT} of #`, `leave (?:me |us |you )?# short`, `${WHAT_ARRIVES} ${BE}# (?:less|short)`,
    `(?:# में से )?# (?:का )?(?:कम|shortage|short)(?: ${HINDI_FALL})?`, `# का फर्क(?: ${HINDI_FALL})?`, "# का shortage remaining", "# का इंतजाम (?:करने )?(?:पडेंगे|होंगे)", `(?:${I_HINDI} )?# (?:और|extra) (?:चाहिए(?: होंगे)?|लगेंगे|दूंगा|${HINDI_PAY})`,
    `extra # (?:चाहिए(?: होंगे)?|लगेंगे|${HINDI_PAY})`,
    `(?:# (?:और )?|और # )${HINDI_ADD} (?:पडेंगे|होंगे)`,
  ], [...NOW, ...TOTAL, MY_OWN, FOR_NEEDED, FOR_FEE, "fee(?= # (?:का )?कम)", "separately", "अलग से", "मुझे", "हमें", "than (?:i need|what i need|(?:full )?(?:course(?: fee)?|fee)|#(?: course(?: fee)?| fee)?)", DUE_TO_FEE, "(?:out of|from) (?:full |whole )?#", "# का (?:bill|course|(?:course का )?fee) का लिए"]],
  ["short", [`(?:i|we|you) ${MUST} (?:pay|give) # ${MY_OWN}`, `(?:remaining )?# (?:i|we|you) ${MUST} (?:pay|give|${ADD}) ${MY_OWN}`, `(?:${I_HINDI} )?(?:# (?:और )?${MY_OWN}|${MY_OWN} #) (?:${HINDI_PAY}|दूंगा)`], [...NOW, "मुझे(?= (?:#|अपनी|खुद))", "हमें"]],
  ["arrives", [
    `(?:(?:i|we|you) )?${WILL}(?:can )?(?:am )?(?:get|receive|have) (?:full |whole )?#(?: instead of #)?`,
    `(?:full |whole )?# (?:(?:will|would|is|are|be) )*(?:come|reach|arrive|receive|credited)(?: in)?`, `# (?:(?:will|would) )?reach (?:(?:my|your) )?(?:own )?(?:bank account|bank|account|hand)`, `(?:(?:my|your) )?(?:bank )?account ${WILL}(?:get|receive|have) #`, `(?:${LENDER}|loan) ${WILL}(?:give|send|transfer)(?: me)? (?:remaining )?#`, "give (?:me |us )?remaining #", `${AFTER_CUT} ${LENDER} ${WILL}(?:give|send|transfer)(?: me)? (?:remaining )?#`, `(?:(?:loan|amount|loan amount|it|that) )?${WILL}come as #`,
    `(?:it|that|this|loan|they) ${WILL}(?:can )?cover #(?: of (?:it|${THE_FEE}))?`, "(?:# में से |जो )?# (?:(?:is|will|would|be) )*remaining(?: over)?(?: (?:है|होंगे|रहेंगे))?", "remaining # (?:(?:is|will|would|be) )*(?:come|receive|credited)", "# (?:is|will be|would be) (?:available|with me|in (?:my )?(?:own )?(?:bank account|bank|account|hand))", "# will be (?:there|paid)", `${LENDER} (?:${AFTER_FEE}|${AFTER_CUT}) # देंगे`, "(?:and )?leave (?:me |us |you )?(?:with )?#", "remaining (?:(?:amount |पैसे )?(?:is|will be) )?#(?: है)?",
    "send me #", "# is what (?:(?:i|we) (?:will )?(?:get|receive)|(?:will )?reach (?:me|my (?:bank )?account|my bank))", `${WHAT_ARRIVES} (?:is|${WILL}be|come to) #`,
    `(?:it|that|this|loan|(?:processing )?${FEE}|${LENDER}) ${WILL}leave (?:me )?with #`, "(?:# में से )?remaining # देंगे", `(?:${LENDER} )?# भेजेंगे`, "total # में से # remaining", "(?:# में से )?(?:(?:पूरे|remaining) )?# (?:आ जाएंगे|आएंगे|मिलेंगे|पहुंचेंगे)(?: है)?", "(?:आएंगे|मिलेंगे) #", `(?:${LENDER}|loan) # देंगे`,
  ], [...NOW, "as (?:rest|remaining)", IN_HAND, "(?:from|loan|bank|company)(?: loan| bank| company| them)? से", "from (?:loan|bank|company|them)", "in end", "(?:out of|from) (?:full |whole )?#", "for me", "for (?:my )?(?:college|course)", AFTER_FEE, AFTER_CUT, DUE_TO_FEE, IF]],
  ["arrives", ["(?:me|in hand|(?:in |to )?my (?:bank )?account) is #"]],
  ["cut", ["(?:cut|processing) (?:amount|पैसे) is #", "(?:company|bank|lender) # (?:स्वतःकडे|स्वताकडे) रख लेंगे", `(?:processing )?${FEE} का # (?:चले )?जाएंगे`, `(?:${LENDER} )?# processing (?:का|में) ${HINDI_CUT}`], ABOUT_CUT.filter((extra) => extra !== "processing")],
  ["cut", [
    `${THEY_CUT} (?:${FEE} (?:of )?)?#`, `# (?:${FEE} )?${IS_CUT}`, `# (?:will )?go (?:in|to|for|as) (?:processing )?${FEE}`, `# (?:is |are |will be )?gone(?: (?:in|to|for|as) (?:their )?(?:processing )?${FEE})?`, `(?:rest |remaining )?# (?:is )?for (?:their )?(?:processing )?${FEE}`, `(?:due to|of) (?:their |that |this )?# (?:processing )?${FEE}`, `# (?:processing )?${FEE} में (?:(?:चले|कट|निकल) )?जाएंगे`, `${FEE} (?:of )?# ${IS_CUT}`, "it will come after cut #",
    `(?:${LENDER} )?(?:${FEE} )?(?:का )?# (?:का )?(?:${FEE} (?:का )?)?${HINDI_CUT}`, `(?:${LENDER} )?${FEE} ${HINDI_CUT} #(?: का)?`, `# का ${FEE} (?:शुरू में )?लग (?:जाएंगे|रहे)(?: है)?`,
    `# (?:का )?(?:${FEE} )?${LENDER} ${HINDI_CUT}`, `# ${LENDER} ${WILL}(?:cut|take)(?: out)?`, AFTER_CUT,
  ], ABOUT_CUT],
  ["fee", [`(?:(?:course|full|whole|total|पूरे) )*${FEE} (?:(?:is|of|take) )?#(?: है)?`, `# (?:is |of |as )?${FEE}`, `course का ${FEE} # है`], NOW],
  ["fee", [`there (?:is|will be) (?:# processing ${FEE}|processing ${FEE} of #)`, `(?:जो )?processing ${FEE} (?:(?:is|of|take|eat up|है) )?#(?: (?:है|off top))?`, `(?:(?:of )?# (?:is |as )?|# का )processing ${FEE}(?: है)?`]],
  ["needed", ["(?:if|when|for) (?:(?:full|whole|total|course) )*(?:fee|bill) (?:(?:is|of) )*#", "(?:my )?(?:(?:full|whole|total|course) )*bill (?:is|of) #", "there is (?:# bill|bill of #)", `(?:(?:i|we|you) ${WILL})?need (?:full )?#`, `(?:my )?(?:course|college|institute|school) ${WILL}(?:need|wants?|asks? for|requires?) #`, "(?:my )?course (?:is|cost)(?: of)? #", "course # का है", `# ${BE}(?:needed|required)`, "# चाहिए(?: होंगे)?", "# का जरूरत है", "चाहिए #", "# का course है", "(?:पूरे )?course का (?:fee )?# है", "(?:college|course) को # (?:देने|भरने) है"], [...NOW, FOR_FEE, "मुझे", "हमें", ...TOTAL, IF]],
  ["loan", ["(?:my )?loan(?: amount)?(?: (?:is|of|for)){0,2} #", "loan # का है", "# का loan(?: है)?", "# (?:is )?loan(?: है)?", "loan का # है", "(?:(?:my|total|full|approved|sanctioned) )+(?:(?:loan|amount|loan amount) )?(?:is|of) #"], NOW],
  // "80,000 are approved", before what is cut from them.
  ["loan", ["(?:loan |मंजूर |भले ){1,3}# (?:हुए|होंगे|है)(?: है)?", "# (?:का )?(?:loan )?मंजूर (?:हुए|होंगे|है)(?: है)?(?: फिर भी)?"]],
  ["denied", [
    `(?:${LOAN} )?(?:(?:is|are|will be|will|would) )?not (?:be )?(?:enough|sufficient) (?:${FOR_NEEDED}|for # course)`, "(?:it|that) will not (?:be|become) (?:full )?#", "# पूरे नहीं (?:आएंगे|मिलेंगे|remaining)", "(?:loan का |ऐसा )(?:पूरे )?# नहीं मिलेंगे", "no chance of (?:pay|cover)(?: all)? #(?: with (?:this|it))?", "out of #", "not (?:full )?#", `(?:${LOAN} )?(?:will|would|does|can) not cover (?:full )?#`, "(?:i|we) (?:will|would|do) not (?:get|receive|have) (?:full )?#",
    `(?:(?:i|we) ${WILL}(?:get|receive) |(?:which|that|it) is )?less than #(?: ${WILL}(?:come|reach))?`, "(?:full )?# (?:will|would|do|does|is) not (?:be )?(?:come|reach|receive)", `${NEEDED} (?:will|would|can|could) not be (?:paid|covered)`, "(?:full |whole )?(?:course )?(?:fee|bill) (?:of )?# will not be (?:full|complete)", "(?:(?:पूरे|full) )?# नहीं(?: (?:आएंगे|मिलेंगे|होंगे))?",
  ], [...NOW, IN_HAND]],
  ["reason", [
    `${THEY_CUT} ${FEE}`, `${THEY_CUT} (?:processing )?(?:amount|पैसे)`, `${LENDER} charge ${FEE}`, `${FEE} (?:(?:that|which) )?${IS_CUT}`, `(?:${LENDER} )?${FEE} ${HINDI_CUT}`, `${FEE} ${LENDER} ${HINDI_CUT}`,
    `(?:it|पैसे) will come after (?:cut )?${FEE}(?: is cut)?`,
  ], ABOUT_CUT],
  // Less than the full amount arrives.
  ["reason", [
    `(?:कुछ |थोडे )?पैसे ${HINDI_CUT}`, `(?:some|part of) पैसे ${IS_CUT}`,
    `(?:i|we|you) (?:will|would|do|can) not (?:get|receive) ${FULL_MONEY}`, `not ${FULL_MONEY} will (?:come|reach|arrive|receive)`, `${FULL_MONEY} (?:will|would|do|does|is|are) not (?:be )?(?:come|reach|arrive|receive)`,
    `less (?:amount |पैसे |loan )?${BE}${WILL}(?:come|reach|arrive|receive)`, `(?:i|we|you) ${WILL}(?:get|receive) less(?: amount| पैसे)?`,
    `${LENDER} ${WILL}(?:give|send) less(?: amount| पैसे)?`, `(?:amount|पैसे|what) (?:that )?(?:i|we) ${WILL}(?:get|receive) ${BE}less`,
    "पूरे (?:पैसे )?नहीं (?:आएंगे|मिलेंगे)(?: है)?", "पैसे पूरे नहीं (?:आएंगे|मिलेंगे)(?: है)?", "कम पैसे (?:आएंगे|मिलेंगे)(?: है)?", "पैसे कम (?:आएंगे|मिलेंगे)(?: है)?",
  ], [...NOW, IN_HAND, AFTER_FEE, "than (?:full )?(?:loan|course|fee|amount)(?: fee| amount)?"]],
  ["no", [
    `(?:i|we) (?:will|would|can) not (?:be able to )?(?:pay|cover) (?:for )?(?:the )?(?:${THE_FEE}|(?:full |whole )?bill)`,
    `(?:${LOAN} )?(?:will|would|do|does|can|could) not(?: be)?(?: ${COVER})?(?: ${COURSE}){0,2}`, `${THE_FEE} (?:will|would|do|does|can|could|is) not(?: be)? ${COVER}(?: ${COURSE}){0,2}`, `(?:${LOAN} )?(?:(?:is|are) )?not (?:${COVER}|fully|full|all of it)`,
    `# (?:(?:is|will be|would be) not|(?:will|would) not be) ${any("enough", "sufficient")}`, `# will not cover ${COURSE}`, `${COURSE} will not be covered (?:with|by|from) #`,
    "(?:i|we) (?:will|would|do) not have enough(?: पैसे)?", "(?:it|that|this|loan) (?:will|would|does) not work(?: out)?", `(?:${LOAN} )?(?:will|would|do|does|can|could) not (?:be able to )?pay (?:for )?${COURSE}(?: ${COURSE})?`, "(?:i|we|you) (?:will be |am |are )?short(?: of (?:some )?पैसे)?",
    `${any(LOAN, "i", "we", "you", "there")} (?:am|is|are|will be|would be|will fall|falls?|come) (?:short|shortage|shortfall|gap|less)(?: by (?:processing )?${FEE}(?: amount)?)?`,
    `(?:पैसे |loan )?कम ${any("पडेंगे", "पड जाएंगे", "होंगे")}`,
    "(?:ऐसा )?नहीं हो (?:सकता|सकते|सकती)", "(?:loan )?से (?:पूरे )?course नहीं (?:हो पाएगी|होंगे)", "नहीं (?:भरेगी|भर पाएगी) पूरे", "(?:वो )?loan (?:पूरे )?(?:course का )?fee नहीं देंगे",
    "(?:loan |वो )?(?:से )?काम नहीं चलेगा", "(?:loan |वो |इससे )?(?:(?:पूरे|course|fee|का) ){0,4}cover नहीं (?:करेगा|होंगे|हो पाएगी|कर पाएगी)", "पूरे नहीं पडेंगे",
    "(?:(?:मैं|हम|इससे|(?:वो )?loan|full|से|# से|# में|पूरे|course|fee|पैसे|का) ){0,6}नहीं (?:भरेगी|भर पाएगी|भर जाएंगे|जाएंगे|निकलेगी|निकल पाएगी|चुका पाएगी)",
    // "फीस नहीं होगी" says that there is no fee.
    "(?:(?:loan|से|# से|# में|पूरे|पूरे fee|fee पूरे|course का fee पूरे|course का पूरे fee|पैसे) ){0,3}नहीं (?:होंगे|हो पाएगी|हो जाएंगे)", "(?:# |loan )?काफी नहीं(?: (?:है|होंगे))?",
  ], [...NOW, ...ALONE, FOR_NEEDED, FOR_FEE]],
  ["yes", [
    `(?:${any(LOAN, THE_FEE)} )?(?:(?:will|would|does|can|is|be) )*${COVER}(?: ${COURSE}){0,2}`, "(?:(?:loan|से|पूरे|fee|पैसे) ){0,3}(?:भरेगी|भर जाएंगे|हो जाएंगे)", "(?:it|loan) (?:will|does)",
  ], [...NOW, FOR_FEE, `even ${AFTER_FEE}`]],
  ["feeReference", [`(?:(?:it|that) )?(?:is|of) (?:their |processing )*${FEE}`, "that is what they (?:cut|take)", `उतना (?:पैसे )?${HINDI_CUT}`]],
  ["shortReference", [
    `(?:i|we|it) ${BE}short by that much`,
    `(?:i|we) ${MUST} (?:pay|${ADD}) (?:that much|(?:that|it) ${MY_OWN})`, `that much (?:i|we) ${MUST} (?:pay|${ADD})`, `that is what (?:i|we) ${MUST} (?:pay|${ADD}) ${MY_OWN}`,
    `वो (?:पैसे )?(?:मुझे )?${MY_OWN} (?:${HINDI_PAY}|दूंगा|${HINDI_ADD} (?:पडेंगे|होंगे))`, `वो (?:पैसे )?(?:मुझे )?अलग से (?:${HINDI_PAY}|${HINDI_ADD} (?:पडेंगे|होंगे))`,
  ]],
  ["context", [`after (?:processing )?(?:${FEE}|cut)`, "(?:i|we) (?:do|will) not get (?:it|that) back", `(?:everything|all) else ${WILL}(?:be )?(?:come|receive)`, "वो वापस (?:भी )?नहीं मिलेंगे", `(?:i|we) ${MUST} (?:pay|${ADD}) (?:rest|remaining|difference) ${MY_OWN}`, `due to (?:their )?processing ${FEE}`, `(?:i|we) ${MUST} (?:pay|${ADD}) (?:rest|remaining|difference)`, `(?:there (?:is|will be) )?(?:their )?processing ${FEE}(?: (?:है|लगेंगे|is there))?`, `(?:all )?rest(?: of (?:it|everything))? ${WILL}(?:be )?(?:come|receive)`, `(?:what is |whatever is )?remaining ${WILL}(?:be )?(?:come|receive)`, "(?:फिर )?(?:जो )?remaining(?: (?:है|पैसे))?(?: वो)? (?:आ जाएंगे|आएंगे|मिलेंगे)"]],
  ["amount", ["(?:(?:it|that|which|answer|amount|वो) (?:is|will be|would be|means|(?:(?:will|would) )?come to) |is |come to )?#(?: (?:है|होंगे|हो जाएंगे))?"], [...NOW, ...TOTAL, AFTER_FEE, AFTER_CUT]],
];

/** Nukta and nasal signs as in `clean`. "#", "N" and "P" stand for their numbered tokens. */
const spell = (pattern: string): string =>
  pattern.normalize("NFD").replace(/\u093c/g, "").replace(/ँ/g, "ं").replace(/#/g, "#\\d+").replace(/[NP]/g, "$&\\d+");

const compile = (rows: readonly Row[]) =>
  rows.map(([role, cores, extras = []]) => ({
    role,
    core: new RegExp(`^(?:${cores.map(spell).join("|")})$`),
    extras: extras.length > 0 ? new RegExp(` (?:${extras.map(spell).join("|")})(?= )`, "g") : null,
  }));

const KNOWN: Readonly<Record<Topic["kind"], ReturnType<typeof compile>>> = {
  course_fee: compile([...COURSE_FEE, ...COMMON, ...en.fee, ...hi.fee, ...mr.fee]),
  late_charge: compile([...COMMON, ...LATE_CHARGE, ...en.late, ...hi.late, ...mr.late]),
  exit_fee: compile([...EXIT_FEE, ...SHARE, ...COMMON]),
  amount: compile([...COMMON, ...PLAIN, ...SHARE]),
};

/** What a clause may be cut after when no pause was written: a Hindi verb that ends a statement. */
const ENDS_STATEMENT = /^(?:है|करके|आएंगे|मिलेंगे|पडेंगे|भरेगी|पाएगी|होंगे|जाएंगे|लगेंगे|कटेंगे|लेंगे|रहेंगे|दूंगा|से|remaining|मिलाकर|कटकर|कर|हुए|लिए|miss)$/;
const JOINS = /^(?:and|means|which|और|तो|पर|फिर)$/;
/** After an amount or a cut these start a statement of their own: "they take 3,600 I get 76,400". */
const STARTS_STATEMENT = /^(?:i|we|मुझे|हमें)$/;
/**
 * What may follow a "no" that opens a clause with no pause after it. "No I will get 76,400" answers the question.
 * "No fee is cut" does not, and a list of the words that could be denied would never be complete.
 */
const AFTER_NO = /^(?:i|we|it|they|that|this|there|still|not|मुझे|मेरे|वो|अभी|अब)$/;

/** "कम पड़ेंगे ना", "kaat lenge na": "isn't it" after a verb. */
const TAG = /( (?:पडेंगे|लगेंगे|होंगे|मिलेंगे|आएंगे|लेंगे|जाएंगे|कटेंगे|काटेंगे|रहेंगे|हुए|each)) (?:ना|न|na)$/;
const I_PAY = /(?:दूंगा|(?:देने|भरने) (?:है|होंगे|पडेंगे))$/;
function match(topic: Topic["kind"], tokens: readonly string[]): Statement | null {
  // "है ना" is "isn't it".
  const words = tokens.filter((token) => token !== "तो").join(" ").replace(/ है (?:ना|न|na)(?= |$)/g, " है").replace(TAG, "$1");
  // "मैं दो किस्तों पर 1,000 दूँगा": the verb already says who pays.
  const clause = I_PAY.test(words) ? words.replace(/(?<=^| )(?:मैं|हम) /, "") : words;
  let said = clause;
  const found = KNOWN[topic].find(({ core, extras }) => {
    said = clause;
    if (core.test(said)) return true;
    if (extras) said = ` ${clause} `.replace(extras, "").trim();
    return extras !== null && core.test(said);
  });
  if (!found) return null;
  const indexes = (letter: string) => tokens.filter((t) => t.startsWith(letter) && /^.\d+$/.test(t)).map((t) => Number(t.slice(1)));
  return { role: found.role, amounts: indexes("#"), counts: indexes("N"), percents: indexes("P"), clause, core: said };
}

/**
 * "No 3,600 short" says no, then the amount. "No 3,600 is cut" and "no 3,600 more is needed" may deny it, so only the
 * plainest statements may follow a "no" without a pause.
 */
const isPlain = ({ role, clause }: Statement): boolean =>
  role === "amount" || role === "arrives" || (role === "short" && !/(?:shortage|gap|shortfall|difference|needed|required|more|extra|और|have to|need to|must|should|पडेंगे$(?<!कम पडेंगे))/.test(clause));

/** No statement is this long, so a longer clause is unknown without trying every way to cut it. */
const MAX_CLAUSE = 40;

/** The statements in a clause, or null when any part of it is unknown. `opens` is true for the answer's first clause. */
export function understand(topic: Topic["kind"], clause: readonly string[], opens: boolean): Statement[] | null {
  if (clause.length > MAX_CLAUSE) return null;
  if (clause.includes(topic === "exit_fee" ? "bank" : "gym")) return null;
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
    if (start === 0 && clause[0] === "yes") return prepend(match(topic, ["yes"]), from(1));
    if (start === 0 && /^(?:no|नहीं)$/.test(clause[0]!)) {
      const isAmount = opens && clause[1]!.startsWith("#");
      const next = isAmount || AFTER_NO.test(clause[1]!) || clause.slice(1).some((word) => /^(?:not|नहीं)$/.test(word)) ? from(1) : null;
      return isAmount && next && !isPlain(next[0]!) ? null : prepend(match(topic, ["no"]), next);
    }
    if (JOINS.test(clause[start]!) && start + 1 < clause.length) return from(start + 1);
    for (let i = start + 1; i < clause.length; i++) {
      const joins = JOINS.test(clause[i]!);
      const starts = STARTS_STATEMENT.test(clause[i]!) && /^(?:#\d+|cut|taken|fee|remaining)$/.test(clause[i - 1]!);
      if (!joins && !starts && !ENDS_STATEMENT.test(clause[i - 1]!)) continue;
      const left = match(topic, clause.slice(start, i));
      const next = left && i + (joins ? 1 : 0) < clause.length ? prepend(left, from(joins ? i + 1 : i)) : null;
      if (next) return next;
    }
    return null;
  };
  return from(0);
}

const prepend = (first: Statement | null, rest: Statement[] | null): Statement[] | null => (first && rest ? [first, ...rest] : null);

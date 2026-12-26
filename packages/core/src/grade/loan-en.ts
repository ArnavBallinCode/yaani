import type { Row } from "./statements";

// These patterns use the canonical spellings in words.ts. Each # keeps its role
// through to judge.ts, even when the next clause refers to it as "that much".
const WILL = "(?:(?:will|would) )?";
const NEED_TO = `(?:i|we) ${WILL}(?:need to|have to|must)`;
const LENDER = `(?:they|bank|lender|company) ${WILL}`;
const FEE = "(?:that |their )?(?:processing )?(?:fee|charge)";
const EARLY = "(?:upfront|up front|straight away|right away|immediately|first|off top)";
// clean() expands both "its" and "it's" to "it is".
const DEDUCT = `${LENDER}(?:cut|take(?: out)?) (?:it is )?${FEE}`;
const AFTER = `(?:after|once) (?:${DEDUCT}|${FEE} (?:come out|is cut|is taken out))`;
const ACCOUNT = "(?:in|into) (?:my |our )?(?:bank )?account";

export const fee: Row[] = [
  ["disbursed", [
    `# loan minus # ${FEE} (?:means|equals|leave|is) #(?: come| in hand| ${ACCOUNT})?`,
    `# loan (?:leave|means) # (?:in hand|${ACCOUNT})`,
  ]],
  ["cut", [
    `${FEE} ${WILL}(?:take|cut|eats? up) #(?: ${EARLY})?`,
    `${LENDER}(?:take|cut) # ${EARLY}`,
  ]],
  ["reason", [
    `${LENDER}charge(?: me| us)? ${FEE} ${EARLY}`,
    `${DEDUCT}(?: ${EARLY})?(?: and (?:i|we) (?:do|will|would) not get it back)?`,
    AFTER,
  ]],
  ["arrives", [
    `# ${WILL}(?:lands?|ends? up|go|(?:get|be|is) (?:deposited|credited)) ${ACCOUNT}`,
    `${LENDER}(?:deposit|credit|transfer) # ${ACCOUNT}`,
    `(?:it|that|this|loan|${FEE}) ${WILL}leave (?:me|us) with #`,
    `(?:i|we) ${WILL}(?:get|receive) #`,
  ], [AFTER, "for (?:my |our )?(?:college|course)(?: fee)?"]],
  ["arrives", ["what (?:i|we) (?:get|receive) is #"]],
  ["needed", ["(?:college|course|institute|university) (?:wants?|needs?|requires?|charge) (?:full )?#"]],
  ["needed", ["(?:full )?# is due (?:at|on) admission"]],
  ["short", [`${NEED_TO} (?:put in|contribute|add) # (?:myself|ourselves)`]],
  ["denied", ["no (?:chance|way) of (?:pay|cover) (?:all |full |whole )?# with (?:this(?: loan)?|loan|it)"]],
  ["shortReference", [`${NEED_TO} (?:put in|pay|add) that much from (?:my|our) side`, `(?:i|we) (?:am|are|${WILL}(?:be|fall)) (?:short (?:by )?that much|that much short)`]],
  ["context", [`${NEED_TO} (?:find|cover|pay|make up) (?:remaining|rest|difference|gap)`], ["myself", "ourselves", "from my own जेब"]],
];

const CHARGE = "(?:late |late payments |extra )?(?:charge|penalty|fee)";
const TOTAL = "(?:combined|total|overall)";
const EXTRA = "(?:(?:another|extra) #|# (?:extra|more))";
const APART = "(?:apart from|on top of|in addition to|besides) (?:(?:my |our )?(?:both |N )?(?:regular |usual )?(?:instalments|payments|dues)(?: themselves)?|what (?:i|we) (?:already owe|owe already|owe))";
const FOR_CHARGES = `(?:for|to cover) (?:that|(?:those |these )?${CHARGE})`;
const TOTALS = ["altogether", "in all", "in total"];
const BOTH = "(?:for both(?: of them|(?: miss)? (?:instalments|payments))?(?: together)?|both (?:instalments|payments) (?:put )?together)";

// A borrower may recap the original loan before answering the late fee.
// Only the processing charge can be quoted as an earlier deduction.
const PROCESSING = "processing (?:fee|charge)";
const BANK = "(?:my |our )?(?:bank(?: account)?|account)";
export const late: Row[] = [
  ["loan", ["# (?:was )?approved(?: loan)?", "(?:my )?loan (?:was )?approved for #"]],
  ["cut", [
    `# (?:is |was )?${PROCESSING}(?: (?:is |was |get )?(?:already )?cut(?: first| beforehand| from #)?)?`,
    `${PROCESSING} (?:(?:is|was) #|# is already gone)`,
  ]],
  ["arrives", [
    `# (?:is what )?(?:come|reach|hits?) (?:in |to )?${BANK}`, `# in ${BANK}`,
    `(?:i|we) (?:got|receive) # in ${BANK}`, `they credited # to ${BANK}`,
    `${BANK} (?:got|get) #(?: after # ${PROCESSING})?`,
    "(?:i|we) get # in end", `पैसे that reach ${BANK} is #`,
  ]],
  ["context", ["for miss N instalments", "for late ones", "question is extra for N miss instalments"]],
  ["context", ["that is separate"]],
  ["amount", ["late (?:fee|charge) (?:is|are) #(?: extra)?", "# (?:will be|is) (?:extra|late) (?:fee|charge)"]],
  ["dues", [`(?:i|we) ${WILL}still owe (?:both|N) (?:instalments|payments)`]],
  ["each", [
    "each times (?:i|we) miss (?:one|instalments|payments) it is #",
    "(?:at|that is) # extra per (?:one|miss (?:instalments|payments))",
  ]],
  ["amount", ["N late ones means # extra(?: to pay)?"]],
  ["amount", [
    `${EXTRA} for (?:me|us)`,
    `${EXTRA} (?:as|in) ${CHARGE}`,
    `${NEED_TO} clear ${CHARGE} of #`,
    `(?:it|that|this) (?:brings?|takes?) (?:${CHARGE}|total) (?:up )?to #`,
    `(?:it|that|this|${TOTAL} ${CHARGE}) works? out to #(?: extra)?`,
    `${TOTAL} ${CHARGE} (?:is|come to|${WILL}be) #`,
    `(?:i am|we are|(?:i|we) (?:will|would) be) (?:out #(?: extra| more)?|# out of जेब)`,
    `(?:i|we) ${WILL}owe ${EXTRA}`,
    `${NEED_TO} (?:pay|budget|set aside|put aside) ${EXTRA}(?: ${FOR_CHARGES})?`,
    `${NEED_TO} (?:budget|set aside|put aside) # ${FOR_CHARGES}`,
  ], [...TOTALS, APART, BOTH]],
  ["context", [APART, BOTH]],
  ["totalReference", [`(?:it|this|that) is ${TOTAL} ${CHARGE}`]],
  ["sum", ["# N times works? out to #(?: extra)?(?: for (?:me|us))?"]],
  ["sum", ["(?:another |extra )?# on top of # (?:make|is|equals) #"], TOTALS],
];

import type { Row } from "./statements";

// Patterns use the canonical words from words.ts. Keep each amount with its
// verb so a fee, the missing money and what reaches the account stay distinct.
const lender = "(?:bank|company|(?:ये|वो) लोग)";
const processing = "(?:processing )?(?:fee|charge)";
const upfront = "(?:पहले|अपफ्रंट|शुरू में|शुरुआत में)";
const notReturned = "और (?:वो )?वापस (?:भी )?नहीं (?:मिलेंगे|आएंगे)";
const afterCut = `(?:कटौती का बाद|${processing} (?:कटने का बाद|काट का|कट का|कटकर))`;
const fullFee = "(?:course का )?(?:पूरे )?fee";
const usingLoan = "(?:इससे|(?:इस )?loan से)";

export const fee: Row[] = [
  // Hinglish mixes English amount words with Hindi verbs. Keep the verb
  // attached to its amount so a fee cannot do duty as the deposit.
  ["cut", [
    "# (?:सबसे|sabse) पहले काट लेंगे(?: है)?", "# पहले कट (?:jaate|जाते)",
    "# processing fee लग जाएंगे", "# processing fee cut होते before पैसे (?:hit|hits|reach) (?:my )?account",
  ]],
  ["arrives", [
    "# आएंगे ultimately", "# come होते है", "loan amount # आएंगे after # (?:processing fee )?cut",
  ]],
  ["denied", ["# से कम रह जाएंगे", "# पूरे नहीं", "# का जगह"]],
  ["no", ["full fee नहीं (?:दे|de) पाएगी", "पूरे नहीं होते"]],
  ["reason", ["वो काट लेंगे (?:ना )?पहले", "वो काटेंगे"]],
  ["disbursed", ["# का जगह # (?:आएंगे|मिलेंगे)(?: है)?"]],
  ["no", ["पूरे fee नहीं (?:भरा|भरी) जाएंगे", "loan पूरे नहीं भरता"]],
  ["short", [
    "(?:वो )?# का (?:गैप|gap) रह जाएंगे", "remaining # (?:मुझे|हमें) देने पडेंगे", "# short (?:rehta|रहता) है",
  ]],
  ["no", ["ना"]],
  ["no", [
    "पूरे नहीं पडेंगे", "काम नहीं (?:चलेगा|चलेगी|चलेंगे)",
    "(?:(?:ये|यह|loan) )?(?:कवर|cover) नहीं (?:करेगा|करेगी|होंगे)",
    `(?:(?:मैं|हम) )?(?:${fullFee} )?नहीं भर (?:पाऊंगा|पाऊंगी|पाएगी)`,
  ], [usingLoan]],
  ["loan", [
    "(?:loan )?मंजूर (?:भले )?# हुए(?: है)?",
    "# (?:का loan )?मंजूर (?:हुए|है)(?: है)?",
  ]],
  ["cut", [
    `# (?:का )?${processing}(?: में)? (?:कटेंगे(?: है)?|कट जाएंगे|निकल जाएंगे)`,
    "# processing का निकल जाएंगे",
  ], [upfront, "(?:उसमें|इसमें|loan में) से"]],
  // "Not returned" describes only the upfront fee, never a loose amount.
  ["cut", [`# (?:का )?${processing} ${upfront} (?:लग जाएंगे|लगेंगे|कटेंगे|कट जाएंगे)(?: ${notReturned})?`]],
  ["arrives", [
    `${lender} # (?:देंगे|भेजेंगे)`, "# (?:remaining|आएंगे|मिलेंगे)(?: है)?",
  ], [afterCut, "(?:इस )?loan में से", "(?:मेरे )?(?:bank )?(?:हाथ|account) में", "मुझे", "हमें"]],
  ["arrives", [`${upfront} पैसे काट लेंगे (?:मेरे )?(?:bank|(?:bank )?account) में # (?:आएंगे|मिलेंगे)`]],
  ["needed", ["(?:course|कॉलेज|स्कूल) वाले (?:पूरे )?# मांग रहे है"]],
  ["needed", ["(?:कॉलेज|स्कूल) को # (?:देने|भरने) (?:है|होंगे|पडेंगे)"]],
  ["needed", ["(?:इस )?course (?:का (?:पूरे )?fee )?का लिए # चाहिए(?: होंगे)?"], ["मुझे", "हमें"]],
  // The fee being kept must be the amount in the preceding statement.
  ["feeReference", [`(?:उतनी|उतना|वो) ${processing} ${lender} (?:रख|काट) लेंगे`]],
  ["shortReference", ["(?:वो|उतना) पैसे (?:मुझे|हमें) (?:अलग से )?(?:जुटाना|जुटाने|लाने) (?:पडेंगे|होंगे)"]],
];

const penalty = "(?:penalty|charge|फाइन)";
const group = "(?:दोनों|तीनों|N)";
const misses = `${group} (?:times|instalments)`;
const pay = "(?:दूंगा|(?:देने|भरना|भरने|भरनी) (?:है|पडेंगे|होंगे))";
const due = `(?:${pay}|लगेंगे|होंगे(?: है)?|हुए|हो जाएंगे)`;
const apart = "(?:(?:अपनी|मेरे|हमारी) )?instalments (?:का अलावा|से अलग)";
const total = ["total", "मिलाकर", "extra", "अलग से", "ऊपर से", "मुझे", "हमें", `${penalty} (?:में|का (?:लिए|(?:taur|तौर) पर))`];

export const late: Row[] = [
  ["loan", ["loan # का (?:था|है)"]],
  ["cut", ["processing (?:fee|charge) # (?:कटी|था|है)", "# processing (?:fee|charge) (?:था|है)"]],
  ["arrives", ["(?:मुझे |मेरे )?(?:account|bank) में # (?:आएंगे|मिले(?: था)?)", "(?:मुझे )?# मिले था"]],
  ["dues", [
    `(?:${group} )?instalments (?:भी )?(?:भरनी|देने) (?:है|होंगे|पडेंगे)`,
    `${group} instalments का पैसे अलग है`,
  ]],
  ["amount", ["late वाली N instalments का # extra जाएंगे", "# extra लगेंगे late fee का लिए"]],
  ["sum", ["N times # मिलाकर"]],
  ["amount", [
    `उनका ऊपर से # (?:का )?${penalty} (?:भी )?${pay}`,
    `late करने का (?:मुझे|हमें) # अलग से ${pay}`,
  ]],
  // Keep every operand in the core. judge.ts recalculates the sum.
  ["sum", [`# और #(?: और #)? मिलाकर (?:total )?# (?:ऊपर से )?${due}`]],
  ["each", [
    "हर times # जुडेंगे है", "(?:दोनों|तीनों) times हर # लगेंगे",
    `हर (?:miss (?:हुए )?)?(?:times|instalments)(?: (?:पर|का))? #(?: का ${penalty})?(?: है| लगेंगे| जुडा| जुडेंगे)?`,
    `(?:उन )?${group} instalments पर हर # लगेंगे`, "N times हर # जुड जाएंगे",
    "(?:अगर )?एक और instalments miss # और (?:जुडेंगे|जुड जाएंगे)",
  ]],
  // Only a missed payment can explain a count. A payment made on time
  // or another person's missed payment cannot match this context.
  ["context", [
    `(?:अगर )?(?:(?:मैं|हम) )?${misses} miss(?: हो (?:गईं|जाएंगे))?(?: है)?`,
    `(?:अगर )?(?:(?:मैं|हम) )?${group} instalments (?:टाइम|समय) पर नहीं (?:भर|दे) (?:पाई|पाया|पाए|पाएगी)`,
    `${group} का ${penalty} (?:जोड (?:लें|दें)|जोडें)`,
  ]],
  ["amount", [
    `${group} (?:का|को) मिलाकर # (?:का )?${penalty} ${due}`,
    `${apart} # (?:और )?${pay}`,
  ], ["मुझे", "हमें", "total", "extra"]],
  ["amount", [
    `${group}(?: (?:times|instalments))? (?:का|में) (?:हुए|होंगे|हो जाएंगे) #`,
    `# का ${penalty} ${due}`, "# का फटका लगेंगे",
    `# ${due}`, `${penalty} का बात कर रहे है (?:वो )?# (?:है|होंगे)`,
    "(?:उसके अलावा )?# और जाएंगे (?:मेरे|अपनी) जेब से",
    `(?:जितने )?loan का बकाया है उसके ऊपर से (?:और )?# ${pay}`,
  ], total],
];

import type { Row } from "./statements";

// As elsewhere, these are whole statements after ./marathi has translated shared words.
const COURSE = "(?:course का )?(?:पूरे )?fee";
const FROM_LOAN = "loan (?:में )?से";
const DEDUCTED = "(?:processing )?fee (?:कटने का बाद|कटकर)";

export const fee: Row[] = [
  ["disbursed", ["# में से # (?:पहले )?गेले # (?:remaining|मिलेंगे|आएंगे)"]],
  ["cut", ["# में से # पहले जाएंगे"]],
  ["no", ["नहीं जमणार", "कम पडेंगे पैसे", "पूरे fee नहीं मिलेंगे"]],
  ["arrives", ["loan का # account में आएंगे"]],
  ["no", [`(?:${FROM_LOAN} (?:${COURSE} )?|${COURSE} ${FROM_LOAN} )नहीं भर जाएंगे`]],
  ["loan", ["(?:loan )?# मंजूर (?:होंगे|है)"]],
  ["cut", [
    "processing fee का # जाएंगे", "# (?:processing )?(?:fee|charge) (?:कटेंगे|काटेंगे|जाएंगे)",
    "(?:processing )?(?:fee|charge) # (?:लेंगे(?: है)?|काटेंगे|जाएंगे)",
  ], ["पहले", "फिर भी", FROM_LOAN, "bank"]],
  ["short", [`${DEDUCTED} # कम पडेंगे`], ["मुझे", "हमें"]],
  ["short", ["(?:क्लासची|course का) fee पूरे भरायची (?:मुझे|हमें) अपनी तरफ से # (?:डालने|भरने|देने) पडेंगे"]],
  ["shortReference", ["उतना कम पडेंगे"]],
  ["context", ["remaining (?:पैसे )?(?:मुझे|हमें) (?:भरने|देने) पडेंगे"]],
  // The loan, deduction and remainder keep their own markers for courseFee in ./judge.
  ["arrives", [
    `(?:# में से )?(?:# )?${DEDUCTED} (?:remaining )?# (?:देंगे|मिलेंगे|आएंगे|भेजेंगे)`,
  ], ["bank", "(?:मेरे )?(?:account|हाथ) में", "मुझे", "पहले"]],
];

const EXTRA = "(?:ऊपर से|extra)";
const PAY = "(?:भरने|देने)(?: पडेंगे| है)?";
const MISSED = "(?:N|दोनों|तीनों)(?: instalments)? (?:miss|का)";
export const late: Row[] = [
  ["loan", ["loan # (?:होतं|होते|है)"]],
  ["cut", ["processing fee # (?:होतं|होते|है)"]],
  ["arrives", ["(?:मेरे )?account में # (?:आले|जमा होंगे)", "मुझे # मिळाले"]],
  ["dues", ["(?:N|दोनों|तीनों) instalments भरायचेच है"]],
  ["amount", [
    `त्यावर ${EXTRA} # ${PAY}`,
    `(?:N|दोनों|तीनों) instalments का रकमेशिवाय (?:मुझे|हमें) # penalty ${PAY}`,
  ]],
  ["each", [
    "(?:दोनों|तीनों) times का हर # धरले",
    "हर miss (?:मागे|ला|केलेल्या instalments पर) #", "प्रत्येकला #",
    "penalty है प्रत्येकाचा #",
  ]],
  ["context", ["(?:मैं )?N instalments (?:miss केलेत|चुकली|चुकल्या)"]],
  ["context", ["बघा"]],
  ["amount", ["total # penalty (?:भरायचा|भरायची|भरायचे)", "होंगे # extra", `# extra ${PAY} तुम्हाला`]],
  // "For that many payments together" names the total. The count still belongs to the claim.
  ["amount", ["ऐसा N (?:instalments|times) का मिलाकर (?:total )?#(?: होंगे| लगेंगे)?"]],
  ["amount", [
    `(?:${EXTRA} #|# ${EXTRA}) (?:जाएंगे(?: मेरे)?|पडेंगे|${PAY})`,
    "penalty (?:होंगे #|# लगेंगे)", "# (?:का )?फटका लगेंगे", "penalty का आकडा # वर जाएंगे",
  ], [MISSED, "मिलाकर", "total", "मुझे", "हमें"]],
  ["sum", [`N times का # मिलाकर (?:total )?#(?: ${PAY}| होंगे)?`]],
];

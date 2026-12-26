import type { Row } from "./statements";

// As elsewhere, these are whole statements after ./marathi has translated shared words.
const COURSE = "(?:course का )?(?:पूरे )?fee";
const FROM_LOAN = "(?:loan में से|यातून|त्यातून|तेवढ्याने)";
const DEDUCTED = "(?:processing )?fee (?:कटने का बाद|कटकर)";

export const fee: Row[] = [
  ["no", [`(?:${FROM_LOAN} (?:${COURSE} )?|${COURSE} ${FROM_LOAN} )नहीं भर जाएंगे`]],
  ["loan", ["(?:loan )?# मंजूर (?:होंगे|है)"]],
  ["cut", [
    "processing fee का # जातील", "# (?:processing )?(?:फीपोटी|शुल्कापोटी) (?:कटेंगे|काटेंगे|जातील)",
    "(?:processing )?(?:फीपोटी|शुल्कापोटी) # (?:लेंगे(?: है)?|काटेंगे|जातील)",
  ], ["पहले", "फिर भी", FROM_LOAN, "bank"]],
  ["short", [`${DEDUCTED} # कम पडेंगे`], ["मुझे", "हमें"]],
  ["short", ["(?:क्लासची|course का) fee पूरे भरायची (?:मुझे|हमें) अपनी तरफ से # (?:डालने|भरने|देने) पडेंगे"]],
  ["shortReference", ["(?:तेवढे|तितके) कम पडेंगे"]],
  ["context", ["remaining (?:पैसे )?(?:मुझे|हमें) (?:भरने|देने) पडेंगे"]],
  // The loan, deduction and remainder keep their own markers for courseFee in ./judge.
  ["arrives", [
    `(?:# में से )?(?:# )?${DEDUCTED} (?:remaining )?# (?:देंगे|मिलेंगे|आएंगे|भेजेंगे)`,
  ], ["bank", "(?:मेरे )?(?:account|हाथ) में", "मुझे", "पहले"]],
];

const EXTRA = "(?:वरचे|वरून|extra)";
const PAY = "(?:भरने|देने)(?: पडेंगे| है)?";
const MISSED = "(?:N|दोनों|तीनों)(?: instalments)? (?:miss|का)";
export const late: Row[] = [
  ["dues", ["(?:N|दोनों|तीनों) instalments भरायचेच है"]],
  ["amount", [
    `त्यावर ${EXTRA} # ${PAY}`,
    `(?:N|दोनों|तीनों) instalments का रकमेशिवाय (?:मुझे|हमें) # penalty ${PAY}`,
  ]],
  ["each", ["(?:दोनों|तीनों) times का हर # धरले"]],
  // "For that many payments together" names the total. The count still belongs to the claim.
  ["amount", ["ऐसा N (?:instalments|times) का मिलाकर (?:total )?#(?: होंगे| लगेंगे)?"]],
  ["amount", [
    `(?:${EXTRA} #|# ${EXTRA}) (?:जातील(?: मेरे)?|पडेंगे|${PAY})`,
    "penalty (?:होंगे #|# बसेल)", "# (?:का )?फटका बसेल", "penalty का आकडा # वर जाईल",
  ], [MISSED, "मिलाकर", "total", "अशा वेळी", "मुझे", "हमें"]],
  ["sum", [`N times का # मिलाकर (?:total )?#(?: ${PAY}| होंगे)?`]],
];

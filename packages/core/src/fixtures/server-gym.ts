// Server only: holds truths and lines that reveal them.
import type { AmountQuestion, CheckVersion, Fact, Localized, Pointer, Script, ServerFixture } from "../types";
import { draft, exitFee, formatNumber as n, locateQuote, percentOf, pointAt, rupees as rs } from "./calc";
import { publicDocs } from "./public";

const { id, terms } = publicDocs["dumroo-gym-v1"];

const quotes = {
  joining: locateQuote(terms, "A joining fee of Rs. 1,000 is payable once at enrolment."),
  monthly: locateQuote(terms, "The membership fee is Rs. 1,500 per month."),
  term: locateQuote(terms, "The membership runs for a minimum of 12 months."),
  leave: locateQuote(
    terms,
    "A member who cancels before the minimum term ends must pay 50% of the membership fees for the remaining months.",
  ),
  renew: locateQuote(
    terms,
    "The membership renews for a further 12 months unless cancelled at least 30 days before it expires.",
  ),
};

// Stated in the terms.
const joiningFee = 1_000;
const monthlyFee = 1_500;
const termMonths = 12;
const leavePercent = 50;
const renewalMonths = 12;
const noticeDays = 30;

// Worked out from the stated values.
const firstYearTotal = joiningFee + termMonths * monthlyFee;

// The situations in the check.
const monthsUsed = { first: 3, retry: 6 };
const fee = {
  first: exitFee(monthlyFee, termMonths, monthsUsed.first, leavePercent),
  retry: exitFee(monthlyFee, termMonths, monthsUsed.retry, leavePercent),
};
const monthsLeft = { first: termMonths - monthsUsed.first, retry: termMonths - monthsUsed.retry };
const allRemaining = { first: monthsLeft.first * monthlyFee, retry: monthsLeft.retry * monthlyFee };

const facts = {
  joiningFee: { kind: "stated", value: joiningFee, unit: "rupees", label: draft("Joining fee, once", "जॉइनिंग फ़ीस, एक बार", "जॉइनिंग फी, एकदाच"), quotes: [quotes.joining] },
  monthlyFee: { kind: "stated", value: monthlyFee, unit: "rupees", label: draft("Monthly fee", "हर महीने की फ़ीस", "महिन्याची फी"), quotes: [quotes.monthly] },
  termMonths: { kind: "stated", value: termMonths, unit: "months", label: draft("Minimum term", "कम से कम इतने महीने", "कमीत कमी इतके महिने"), quotes: [quotes.term] },
  firstYearTotal: {
    kind: "computed", value: firstYearTotal, unit: "rupees", label: draft("First-year total", "पहले साल का कुल खर्च", "पहिल्या वर्षाचा एकूण खर्च"),
    formula: "joining fee + 12 x monthly fee", quotes: [quotes.joining, quotes.monthly],
  },
  leavePercent: { kind: "stated", value: leavePercent, unit: "percent", label: draft("Leaving early, share of the remaining months' fees", "बीच में छोड़ने पर, बाकी महीनों की फ़ीस का हिस्सा", "मध्येच सोडल्यास, उरलेल्या महिन्यांच्या फीचा हिस्सा"), quotes: [quotes.leave] },
  exitFeeAfter3Months: {
    kind: "computed", value: fee.first, unit: "rupees", label: draft("Leaving after 3 months", "3 महीने बाद छोड़ने पर", "3 महिन्यांनंतर सोडल्यास"),
    formula: "50% x (12 - 3) x monthly fee", quotes: [quotes.leave, quotes.monthly, quotes.term],
  },
  exitFeeAfter6Months: {
    kind: "computed", value: fee.retry, unit: "rupees", label: draft("Leaving after 6 months", "6 महीने बाद छोड़ने पर", "6 महिन्यांनंतर सोडल्यास"),
    formula: "50% x (12 - 6) x monthly fee", quotes: [quotes.leave, quotes.monthly, quotes.term],
  },
  renewalMonths: { kind: "stated", value: renewalMonths, unit: "months", label: draft("Renews for", "आगे बढ़ेगी", "पुढे चालू राहील"), quotes: [quotes.renew] },
  noticeDays: { kind: "stated", value: noticeDays, unit: "days", label: draft("Days' notice to stop renewal", "रोकने के लिए इतने दिन पहले बताएँ", "थांबवण्यासाठी इतके दिवस आधी सांगा"), quotes: [quotes.renew] },
} as const satisfies Record<string, Fact>;

const scripts = {
  "gym.guess": draft(
    `It's ${rs(monthlyFee)} a month. How much will you have paid by the end of the first year?`,
    `इसकी फ़ीस ${n(monthlyFee)} रुपये महीना है। पहले साल के आख़िर तक आप कुल कितने पैसे दे चुके होंगे?`,
    `याची फी महिन्याला ${n(monthlyFee)} रुपये आहे. पहिलं वर्ष संपेपर्यंत तुम्ही एकूण किती पैसे भरलेले असतील?`,
  ),
  "gym.reveal_wrong": draft(
    `Actually, it's ${rs(firstYearTotal)}. That's ${termMonths} months at ${rs(monthlyFee)}, plus a ${rs(joiningFee)} joining fee.`,
    `असल में ${n(firstYearTotal)} रुपये। ${termMonths} महीने तक ${n(monthlyFee)} रुपये, और ऊपर से ${n(joiningFee)} रुपये जॉइनिंग फ़ीस।`,
    `खरं तर ${n(firstYearTotal)} रुपये. ${termMonths} महिने ${n(monthlyFee)} रुपये, आणि वर ${n(joiningFee)} रुपये जॉइनिंग फी.`,
  ),
  "gym.reveal_right": draft(
    `That's right, ${rs(firstYearTotal)}. It includes the ${rs(joiningFee)} joining fee.`,
    `बिल्कुल सही, ${n(firstYearTotal)} रुपये। इसमें ${n(joiningFee)} रुपये की जॉइनिंग फ़ीस भी है।`,
    `अगदी बरोबर, ${n(firstYearTotal)} रुपये. यात ${n(joiningFee)} रुपये जॉइनिंग फी पण आहे.`,
  ),
  "gym.term": draft(
    `You're joining for at least ${termMonths} months.`,
    `आप कम से कम ${termMonths} महीने के लिए जुड़ रहे हैं।`,
    `तुम्ही कमीत कमी ${termMonths} महिन्यांसाठी जॉइन करत आहात.`,
  ),
  "gym.leave": draft(
    "If you leave before that, you pay half the fees for the months that are left.",
    "उससे पहले छोड़ने पर, जितने महीने बचे हैं उनकी आधी फ़ीस देनी होगी।",
    "त्याआधी सोडलं, तर जितके महिने उरले आहेत त्यांची अर्धी फी द्यावी लागेल.",
  ),
  "gym.renew": draft(
    `It continues for another ${renewalMonths} months unless you cancel at least ${noticeDays} days before it ends.`,
    `ख़त्म होने से कम से कम ${noticeDays} दिन पहले रद्द नहीं किया, तो मेंबरशिप ${renewalMonths} महीने और चलेगी।`,
    `संपण्याच्या कमीत कमी ${noticeDays} दिवस आधी रद्द केलं नाही, तर मेंबरशिप आणखी ${renewalMonths} महिने चालू राहील.`,
  ),

  "gym.check1": draft(
    `Suppose you stop after ${monthsUsed.first} months and cancel. Do you pay anything more?`,
    `मान लीजिए आप ${monthsUsed.first} महीने बाद जिम छोड़कर मेंबरशिप रद्द कर देते हैं। क्या आपको और पैसे देने होंगे?`,
    `समजा तुम्ही ${monthsUsed.first} महिन्यांनंतर जिम सोडून मेंबरशिप रद्द केली. तुम्हाला आणखी पैसे द्यावे लागतील का?`,
  ),
  "gym.check1_followup": draft("How much, or how is it worked out?", "कितने पैसे, या उसका हिसाब कैसे लगता है?", "किती पैसे, किंवा त्याचा हिशोब कसा होतो?"),
  "gym.check1_near_miss": draft(
    `Think about all the months that are left. How much is it in total, if you leave after ${monthsUsed.first} months?`,
    `जितने महीने बचे हैं, सबको गिनिए। ${monthsUsed.first} महीने बाद छोड़ने पर कुल कितने रुपये होंगे?`,
    `जितके महिने उरले आहेत, ते सगळे मोजा. ${monthsUsed.first} महिन्यांनंतर सोडलं, तर एकूण किती रुपये होतील?`,
  ),
  "gym.check1_outage": draft(
    `How much would you pay to leave after ${monthsUsed.first} months?`,
    `${monthsUsed.first} महीने बाद छोड़ने पर आपको कितने रुपये देने होंगे?`,
    `${monthsUsed.first} महिन्यांनंतर सोडलं, तर तुम्हाला किती रुपये द्यावे लागतील?`,
  ),
  "gym.check1_mistake_all_remaining": draft(
    `That's the full fee for the ${monthsLeft.first} months left. You pay half of it, ${rs(fee.first)}.`,
    `ये तो बचे हुए ${monthsLeft.first} महीनों की पूरी फ़ीस है। आपको इसकी आधी देनी होगी, यानी ${n(fee.first)} रुपये।`,
    `ही तर उरलेल्या ${monthsLeft.first} महिन्यांची पूर्ण फी आहे. तुम्हाला याच्या अर्धी द्यावी लागेल, म्हणजे ${n(fee.first)} रुपये.`,
  ),
  "gym.check1_reexplain": draft(
    `Count the months you won't use, then take half their fees. Leave after ${monthsUsed.first} months and ${monthsLeft.first} are left. Their fees come to ${rs(allRemaining.first)}, so you pay ${rs(fee.first)}.`,
    `जो महीने बचे हैं उन्हें गिनिए, फिर उनकी फ़ीस का आधा कीजिए। ${monthsUsed.first} महीने बाद छोड़ा, तो ${monthsLeft.first} महीने बचे। उनकी फ़ीस ${n(allRemaining.first)} रुपये हुई, इसलिए आप ${n(fee.first)} रुपये देंगे।`,
    `जे महिने उरले आहेत ते मोजा, मग त्यांच्या फीचे अर्धे करा. ${monthsUsed.first} महिन्यांनंतर सोडलं, तर ${monthsLeft.first} महिने उरले. त्यांची फी ${n(allRemaining.first)} रुपये झाली, म्हणून तुम्ही ${n(fee.first)} रुपये द्याल.`,
  ),
  "gym.check1_retry": draft(
    `Now suppose you cancel after ${monthsUsed.retry} months. Do you pay anything more, and how much?`,
    `अब मान लीजिए आप ${monthsUsed.retry} महीने बाद मेंबरशिप रद्द करते हैं। क्या और पैसे देने होंगे, और कितने?`,
    `आता समजा तुम्ही ${monthsUsed.retry} महिन्यांनंतर मेंबरशिप रद्द केली. आणखी पैसे द्यावे लागतील का, आणि किती?`,
  ),
  "gym.check1_retry_followup": draft("How many rupees would that be?", "वो कितने रुपये होंगे?", "ते किती रुपये होतील?"),
  "gym.check1_retry_near_miss": draft(
    `Think about all the months that are left. How much is it in total, if you leave after ${monthsUsed.retry} months?`,
    `जितने महीने बचे हैं, सबको गिनिए। ${monthsUsed.retry} महीने बाद छोड़ने पर कुल कितने रुपये होंगे?`,
    `जितके महिने उरले आहेत, ते सगळे मोजा. ${monthsUsed.retry} महिन्यांनंतर सोडलं, तर एकूण किती रुपये होतील?`,
  ),
  "gym.check1_retry_outage": draft(
    `Now, how much would you pay to leave after ${monthsUsed.retry} months?`,
    `अब बताइए, ${monthsUsed.retry} महीने बाद छोड़ने पर आपको कितने रुपये देने होंगे?`,
    `आता सांगा, ${monthsUsed.retry} महिन्यांनंतर सोडलं, तर तुम्हाला किती रुपये द्यावे लागतील?`,
  ),
  "gym.check1_retry_mistake_all_remaining": draft(
    `That's the full fee for the ${monthsLeft.retry} months left. You pay half of it, ${rs(fee.retry)}.`,
    `ये तो बचे हुए ${monthsLeft.retry} महीनों की पूरी फ़ीस है। आपको इसकी आधी देनी होगी, यानी ${n(fee.retry)} रुपये।`,
    `ही तर उरलेल्या ${monthsLeft.retry} महिन्यांची पूर्ण फी आहे. तुम्हाला याच्या अर्धी द्यावी लागेल, म्हणजे ${n(fee.retry)} रुपये.`,
  ),
  "gym.check1_retry_mistake_first_answer": draft(
    `That was for leaving after ${monthsUsed.first} months. After ${monthsUsed.retry} months, you pay ${rs(fee.retry)}.`,
    `वो तो ${monthsUsed.first} महीने बाद छोड़ने का हिसाब था। ${monthsUsed.retry} महीने बाद छोड़ने पर ${n(fee.retry)} रुपये देने होंगे।`,
    `तो तर ${monthsUsed.first} महिन्यांनंतर सोडण्याचा हिशोब होता. ${monthsUsed.retry} महिन्यांनंतर सोडलं, तर ${n(fee.retry)} रुपये द्यावे लागतील.`,
  ),
  "gym.check1_answer": draft(
    `Leave after ${monthsUsed.retry} months and ${monthsLeft.retry} are left. Half of their fees is ${rs(fee.retry)}.`,
    `${monthsUsed.retry} महीने बाद छोड़ा, तो ${monthsLeft.retry} महीने बचे। उनकी आधी फ़ीस ${n(fee.retry)} रुपये होती है।`,
    `${monthsUsed.retry} महिन्यांनंतर सोडलं, तर ${monthsLeft.retry} महिने उरले. त्यांची अर्धी फी ${n(fee.retry)} रुपये होते.`,
  ),
} as const satisfies Record<string, Script>;

type Key = keyof typeof scripts;

const rubric =
  "The person explains that leaving early costs half, or 50%, of the fees for the months that remain. " +
  'A bare "yes", or "yes" without how it is worked out, does not match. Saying the full remaining fees are due, or that nothing is due, does not match.';

// "Half of 1,500 for each month left" is the right rule without the total, so these two ask again instead of failing.
const perMonthAmounts = [monthlyFee, percentOf(leavePercent, monthlyFee)];

const amountFirst: AmountQuestion<Key> = {
  question: "gym.check1_outage",
  topic: { kind: "exit_fee", monthlyFee, monthsLeft: monthsLeft.first, termMonths, sharePercent: leavePercent },
  truth: fee.first,
  acceptedAmounts: [fee.first],
  quotedAmounts: [],
  nearMissAmounts: perMonthAmounts,
  nearMissReply: "gym.check1_near_miss",
  knownMistakes: [{ amount: allRemaining.first, reply: "gym.check1_mistake_all_remaining" }],
  rubric: null,
};

const amountRetry: AmountQuestion<Key> = {
  question: "gym.check1_retry_outage",
  topic: { kind: "exit_fee", monthlyFee, monthsLeft: monthsLeft.retry, termMonths, sharePercent: leavePercent },
  truth: fee.retry,
  acceptedAmounts: [fee.retry],
  quotedAmounts: [],
  nearMissAmounts: perMonthAmounts,
  nearMissReply: "gym.check1_retry_near_miss",
  knownMistakes: [
    { amount: allRemaining.retry, reply: "gym.check1_retry_mistake_all_remaining" },
    { amount: fee.first, reply: "gym.check1_retry_mistake_first_answer" },
  ],
  rubric: null,
};

const checkFirst: CheckVersion<Key> = {
  ...amountFirst,
  kind: "situation",
  question: "gym.check1",
  expectedYesNo: "yes",
  rubric,
  // The spec accepts the rule here as well as the amount.
  followUp: { ...amountFirst, question: "gym.check1_followup", rubric },
  prismOutage: amountFirst,
};

const checkRetry: CheckVersion<Key> = {
  ...amountRetry,
  kind: "situation",
  question: "gym.check1_retry",
  expectedYesNo: "yes",
  rubric,
  followUp: { ...amountRetry, question: "gym.check1_retry_followup" },
  prismOutage: amountRetry,
};

const say = (en: string, hi: string, mr: string): Localized => ({ en, hi, mr });
const point = (at: Pointer["at"], words: string, mark: Pointer["mark"], note: string | Localized) => pointAt(terms, at, words, mark, note);

const HALF = "50% of the membership fees";
const half = say("half", "आधी", "अर्धी");
const yearOfFees = termMonths * monthlyFee;
const seeMonthsLeft = (used: number, left: number, at: Localized) => point(at, "for the remaining months", "underline", `${termMonths} − ${used} = ${left}`);
const seeHalf = (all: number, pay: number) => point(n(pay), HALF, "circle", `${n(all)} ÷ 2 = ${n(pay)}`);

const pointers: Partial<Record<Key, readonly Pointer[]>> = {
  "gym.guess": [point(n(monthlyFee), "Rs. 1,500 per month", "underline", say("Every month", "हर महीने", "दर महिन्याला"))],
  "gym.reveal_wrong": [
    point(n(monthlyFee), "Rs. 1,500 per month", "circle", `${termMonths} × ${n(monthlyFee)} = ${n(yearOfFees)}`),
    point(n(joiningFee), "joining fee of Rs. 1,000", "circle", `${n(yearOfFees)} + ${n(joiningFee)} = ${n(firstYearTotal)}`),
  ],
  "gym.reveal_right": [point(n(joiningFee), "joining fee of Rs. 1,000", "circle", `${n(yearOfFees)} + ${n(joiningFee)} = ${n(firstYearTotal)}`)],
  "gym.term": [point(String(termMonths), "minimum of 12 months", "circle", say("At least this long", "कम से कम इतना", "कमीत कमी इतके"))],
  "gym.leave": [
    point(say("before that", "उससे पहले", "त्याआधी"), "cancels before the minimum term ends", "underline", say("Leaving early", "बीच में छोड़ना", "मध्येच सोडणे")),
    point(half, HALF, "circle", say("Half", "आधी फ़ीस", "अर्धी फी")),
  ],
  "gym.renew": [
    point(say("another 12 months", "12 महीने और", "आणखी 12"), "renews for a further 12 months", "underline", say("Keeps going", "चलती रहेगी", "चालू राहील")),
    point(String(noticeDays), "at least 30 days before", "circle", say("Cancel before this", "इससे पहले रद्द करें", "याआधी रद्द करा")),
  ],
  "gym.check1_mistake_all_remaining": [seeHalf(allRemaining.first, fee.first)],
  "gym.check1_reexplain": [
    seeMonthsLeft(monthsUsed.first, monthsLeft.first, say("9 are left", "9 महीने बचे", "9 महिने उरले")),
    seeHalf(allRemaining.first, fee.first),
  ],
  "gym.check1_retry_mistake_all_remaining": [seeHalf(allRemaining.retry, fee.retry)],
  "gym.check1_retry_mistake_first_answer": [seeHalf(allRemaining.retry, fee.retry)],
  "gym.check1_answer": [
    seeMonthsLeft(monthsUsed.retry, monthsLeft.retry, say("6 are left", "6 महीने बचे", "6 महिने उरले")),
    seeHalf(allRemaining.retry, fee.retry),
  ],
};

export const gymFixture = {
  id,
  terms,
  facts,
  scripts,
  pointers,
  steps: [
    { id: "guess", kind: "guess", question: "gym.guess", truth: firstYearTotal, quotedAmounts: [monthlyFee] },
    { id: "reveal", kind: "reveal", right: "gym.reveal_right", wrong: "gym.reveal_wrong", quotes: [quotes.joining, quotes.monthly] },
    { id: "explain_term", kind: "explain", script: "gym.term", quotes: [quotes.term] },
    { id: "explain_leave", kind: "explain", script: "gym.leave", quotes: [quotes.leave] },
    { id: "explain_renew", kind: "explain", script: "gym.renew", quotes: [quotes.renew] },
    {
      id: "check1", kind: "check", first: checkFirst, retry: checkRetry,
      reexplain: "gym.check1_reexplain", finalAnswer: "gym.check1_answer", quotes: [quotes.leave],
    },
  ],
  headlines: {
    expected_more: draft(
      "You expected to pay {difference} more than you will in the first year. Now you know before joining.",
      "आपने जितना सोचा था, पहले साल में उससे {difference} कम लगेंगे। अब जुड़ने से पहले आपको ये पता है।",
      "तुम्हाला वाटलं होतं त्यापेक्षा पहिल्या वर्षी {difference} कमी लागतील. आता जॉइन करण्याआधी तुम्हाला हे माहीत आहे.",
    ),
    expected_less: draft(
      "You expected to pay {difference} less than you will in the first year. Now you know before joining.",
      "आपने जितना सोचा था, पहले साल में उससे {difference} ज़्यादा लगेंगे। अब जुड़ने से पहले आपको ये पता है।",
      "तुम्हाला वाटलं होतं त्यापेक्षा पहिल्या वर्षी {difference} जास्त लागतील. आता जॉइन करण्याआधी तुम्हाला हे माहीत आहे.",
    ),
    right: draft(
      `You read this one correctly. The first year costs you ${rs(firstYearTotal)} in total.`,
      `आपने इसे सही समझा। पहले साल का कुल खर्च ${n(firstYearTotal)} रुपये है।`,
      `तुम्हाला हे बरोबर समजलं. पहिल्या वर्षाचा एकूण खर्च ${n(firstYearTotal)} रुपये आहे.`,
    ),
    no_number: draft(
      `The first year costs you ${rs(firstYearTotal)} in total.`,
      `पहले साल का कुल खर्च ${n(firstYearTotal)} रुपये है।`,
      `पहिल्या वर्षाचा एकूण खर्च ${n(firstYearTotal)} रुपये आहे.`,
    ),
  },
} as const satisfies ServerFixture<Key>;

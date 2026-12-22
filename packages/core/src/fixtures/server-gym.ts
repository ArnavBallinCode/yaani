// Server only: holds truths and lines that reveal them.
import type { AmountQuestion, CheckVersion, Fact, Script, ServerFixture } from "../types";
import { draft, exitFee, formatNumber as n, locateQuote, percentOf, rupees as rs } from "./calc";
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
  joiningFee: { kind: "stated", value: joiningFee, unit: "rupees", label: draft("Joining fee, once", "जॉइनिंग फ़ीस, एक बार"), quotes: [quotes.joining] },
  monthlyFee: { kind: "stated", value: monthlyFee, unit: "rupees", label: draft("Monthly fee", "हर महीने की फ़ीस"), quotes: [quotes.monthly] },
  termMonths: { kind: "stated", value: termMonths, unit: "months", label: draft("Minimum term", "कम से कम इतने महीने"), quotes: [quotes.term] },
  firstYearTotal: {
    kind: "computed", value: firstYearTotal, unit: "rupees", label: draft("First-year total", "पहले साल का कुल खर्च"),
    formula: "joining fee + 12 x monthly fee", quotes: [quotes.joining, quotes.monthly],
  },
  leavePercent: { kind: "stated", value: leavePercent, unit: "percent", label: draft("Leaving early, share of the remaining months' fees", "बीच में छोड़ने पर, बाकी महीनों की फ़ीस का हिस्सा"), quotes: [quotes.leave] },
  exitFeeAfter3Months: {
    kind: "computed", value: fee.first, unit: "rupees", label: draft("Leaving after 3 months", "3 महीने बाद छोड़ने पर"),
    formula: "50% x (12 - 3) x monthly fee", quotes: [quotes.leave, quotes.monthly, quotes.term],
  },
  exitFeeAfter6Months: {
    kind: "computed", value: fee.retry, unit: "rupees", label: draft("Leaving after 6 months", "6 महीने बाद छोड़ने पर"),
    formula: "50% x (12 - 6) x monthly fee", quotes: [quotes.leave, quotes.monthly, quotes.term],
  },
  renewalMonths: { kind: "stated", value: renewalMonths, unit: "months", label: draft("Renews for", "आगे बढ़ेगी"), quotes: [quotes.renew] },
  noticeDays: { kind: "stated", value: noticeDays, unit: "days", label: draft("Days' notice to stop renewal", "रोकने के लिए इतने दिन पहले बताएँ"), quotes: [quotes.renew] },
} as const satisfies Record<string, Fact>;

const scripts = {
  "gym.guess": draft(
    `It's ${rs(monthlyFee)} a month. How much will you have paid by the end of the first year?`,
    `इसकी फ़ीस ${n(monthlyFee)} रुपये महीना है। पहले साल के आख़िर तक आप कुल कितने पैसे दे चुके होंगे?`,
  ),
  "gym.reveal_wrong": draft(
    `Actually, it's ${rs(firstYearTotal)}. That's ${termMonths} months at ${rs(monthlyFee)}, plus a ${rs(joiningFee)} joining fee.`,
    `असल में ${n(firstYearTotal)} रुपये। ${termMonths} महीने तक ${n(monthlyFee)} रुपये, और ऊपर से ${n(joiningFee)} रुपये जॉइनिंग फ़ीस।`,
  ),
  "gym.reveal_right": draft(
    `That's right, ${rs(firstYearTotal)}. It includes the ${rs(joiningFee)} joining fee.`,
    `बिल्कुल सही, ${n(firstYearTotal)} रुपये। इसमें ${n(joiningFee)} रुपये की जॉइनिंग फ़ीस भी है।`,
  ),
  "gym.term": draft(
    `You're joining for at least ${termMonths} months.`,
    `आप कम से कम ${termMonths} महीने के लिए जुड़ रहे हैं।`,
  ),
  "gym.leave": draft(
    "If you leave before that, you pay half the fees for the months that are left.",
    "उससे पहले छोड़ने पर, जितने महीने बचे हैं उनकी आधी फ़ीस देनी होगी।",
  ),
  "gym.renew": draft(
    `It continues for another ${renewalMonths} months unless you cancel at least ${noticeDays} days before it ends.`,
    `ख़त्म होने से कम से कम ${noticeDays} दिन पहले रद्द नहीं किया, तो मेंबरशिप ${renewalMonths} महीने और चलेगी।`,
  ),

  "gym.check1": draft(
    `Suppose you stop after ${monthsUsed.first} months and cancel. Do you pay anything more?`,
    `मान लीजिए आप ${monthsUsed.first} महीने बाद जिम छोड़कर मेंबरशिप रद्द कर देते हैं। क्या आपको और पैसे देने होंगे?`,
  ),
  "gym.check1_followup": draft("How much, or how is it worked out?", "कितने पैसे, या उसका हिसाब कैसे लगता है?"),
  "gym.check1_near_miss": draft(
    `Think about all the months that are left. How much is it in total, if you leave after ${monthsUsed.first} months?`,
    `जितने महीने बचे हैं, सबको गिनिए। ${monthsUsed.first} महीने बाद छोड़ने पर कुल कितने रुपये होंगे?`,
  ),
  "gym.check1_outage": draft(
    `How much would you pay to leave after ${monthsUsed.first} months?`,
    `${monthsUsed.first} महीने बाद छोड़ने पर आपको कितने रुपये देने होंगे?`,
  ),
  "gym.check1_mistake_all_remaining": draft(
    `That's the full fee for the ${monthsLeft.first} months left. You pay half of it, ${rs(fee.first)}.`,
    `ये तो बचे हुए ${monthsLeft.first} महीनों की पूरी फ़ीस है। आपको इसकी आधी देनी होगी, यानी ${n(fee.first)} रुपये।`,
  ),
  "gym.check1_reexplain": draft(
    `Count the months you won't use, then take half their fees. Leave after ${monthsUsed.first} months and ${monthsLeft.first} are left. Their fees come to ${rs(allRemaining.first)}, so you pay ${rs(fee.first)}.`,
    `जो महीने बचे हैं उन्हें गिनिए, फिर उनकी फ़ीस का आधा कीजिए। ${monthsUsed.first} महीने बाद छोड़ा, तो ${monthsLeft.first} महीने बचे। उनकी फ़ीस ${n(allRemaining.first)} रुपये हुई, इसलिए आप ${n(fee.first)} रुपये देंगे।`,
  ),
  "gym.check1_retry": draft(
    `Now suppose you cancel after ${monthsUsed.retry} months. Do you pay anything more, and how much?`,
    `अब मान लीजिए आप ${monthsUsed.retry} महीने बाद मेंबरशिप रद्द करते हैं। क्या और पैसे देने होंगे, और कितने?`,
  ),
  "gym.check1_retry_followup": draft("How many rupees would that be?", "वो कितने रुपये होंगे?"),
  "gym.check1_retry_near_miss": draft(
    `Think about all the months that are left. How much is it in total, if you leave after ${monthsUsed.retry} months?`,
    `जितने महीने बचे हैं, सबको गिनिए। ${monthsUsed.retry} महीने बाद छोड़ने पर कुल कितने रुपये होंगे?`,
  ),
  "gym.check1_retry_outage": draft(
    `Now, how much would you pay to leave after ${monthsUsed.retry} months?`,
    `अब बताइए, ${monthsUsed.retry} महीने बाद छोड़ने पर आपको कितने रुपये देने होंगे?`,
  ),
  "gym.check1_retry_mistake_all_remaining": draft(
    `That's the full fee for the ${monthsLeft.retry} months left. You pay half of it, ${rs(fee.retry)}.`,
    `ये तो बचे हुए ${monthsLeft.retry} महीनों की पूरी फ़ीस है। आपको इसकी आधी देनी होगी, यानी ${n(fee.retry)} रुपये।`,
  ),
  "gym.check1_retry_mistake_first_answer": draft(
    `That was for leaving after ${monthsUsed.first} months. After ${monthsUsed.retry} months, you pay ${rs(fee.retry)}.`,
    `वो तो ${monthsUsed.first} महीने बाद छोड़ने का हिसाब था। ${monthsUsed.retry} महीने बाद छोड़ने पर ${n(fee.retry)} रुपये देने होंगे।`,
  ),
  "gym.check1_answer": draft(
    `Leave after ${monthsUsed.retry} months and ${monthsLeft.retry} are left. Half of their fees is ${rs(fee.retry)}.`,
    `${monthsUsed.retry} महीने बाद छोड़ा, तो ${monthsLeft.retry} महीने बचे। उनकी आधी फ़ीस ${n(fee.retry)} रुपये होती है।`,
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
  topic: { kind: "exit_fee", monthlyFee, monthsLeft: monthsLeft.first, termMonths },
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
  topic: { kind: "exit_fee", monthlyFee, monthsLeft: monthsLeft.retry, termMonths },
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

export const gymFixture = {
  id,
  terms,
  facts,
  scripts,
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
    ),
    expected_less: draft(
      "You expected to pay {difference} less than you will in the first year. Now you know before joining.",
      "आपने जितना सोचा था, पहले साल में उससे {difference} ज़्यादा लगेंगे। अब जुड़ने से पहले आपको ये पता है।",
    ),
    right: draft(
      `You read this one correctly. The first year costs you ${rs(firstYearTotal)} in total.`,
      `आपने इसे सही समझा। पहले साल का कुल खर्च ${n(firstYearTotal)} रुपये है।`,
    ),
    no_number: draft(
      `The first year costs you ${rs(firstYearTotal)} in total.`,
      `पहले साल का कुल खर्च ${n(firstYearTotal)} रुपये है।`,
    ),
  },
} as const satisfies ServerFixture<Key>;

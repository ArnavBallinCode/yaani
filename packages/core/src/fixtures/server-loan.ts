// Server only: holds truths and lines that reveal them.
import type { AmountQuestion, CheckVersion, Fact, Localized, Pointer, Script, ServerFixture } from "../types";
import { draft, formatNumber as n, locateQuote, percentOf, pointAt, rupees as rs, yearlyCostPercent } from "./calc";
import { publicDocs } from "./public";

const { id, terms } = publicDocs["udaan-loan-v1"];

const quotes = {
  amount: locateQuote(terms, "The sanctioned loan amount is Rs. 80,000."),
  fee: locateQuote(
    terms,
    "A processing fee of Rs. 3,600, which is not refundable, will be deducted from the sanctioned amount before payment. The borrower will receive Rs. 76,400 in their bank account.",
  ),
  interest: locateQuote(terms, "Interest is charged at 22% per annum on a reducing balance basis."),
  repayment: locateQuote(
    terms,
    "The loan is repayable in 18 equated monthly instalments of Rs. 5,258 each, a total of Rs. 94,644.",
  ),
  late: locateQuote(terms, "Rs. 500 is payable for every instalment not received by its due date."),
  close: locateQuote(
    terms,
    "A borrower who repays the loan in full before the end of the term must pay a charge of 4% of the outstanding principal.",
  ),
  coolingOff: locateQuote(
    terms,
    "The borrower may cancel within 5 days of receiving the money by returning the principal with interest for the days used.",
  ),
};

// Stated in the terms.
const amount = 80_000;
const fee = 3_600;
const received = 76_400;
const interest = 22;
const months = 18;
const instalment = 5_258;
const totalRepaid = 94_644;
const lateCharge = 500;
const closePercent = 4;
const coolingOffDays = 5;

// Worked out from the stated values.
const totalCost = totalRepaid - received;
const yearlyCost = yearlyCostPercent(received, instalment, months);

// The situations in the checks.
const first = { needed: amount, missed: 2 };
const retry = { needed: 78_000, missed: 3 };
const short = { first: first.needed - received, retry: retry.needed - received };
const charges = { first: first.missed * lateCharge, retry: retry.missed * lateCharge };
const missedInstalments = { first: first.missed * instalment, retry: retry.missed * instalment };

const facts = {
  amount: { kind: "stated", value: amount, unit: "rupees", label: draft("Loan amount", "लोन की रकम", "कर्जाची रक्कम"), quotes: [quotes.amount] },
  fee: { kind: "stated", value: fee, unit: "rupees", label: draft("Processing fee, cut first", "प्रोसेसिंग फ़ीस, पहले कटेगी", "प्रोसेसिंग फी, आधीच कापली जाते"), quotes: [quotes.fee] },
  received: { kind: "stated", value: received, unit: "rupees", label: draft("Reaches your bank", "खाते में आएगा", "तुमच्या खात्यात येतील"), quotes: [quotes.fee] },
  interest: { kind: "stated", value: interest, unit: "percent_per_year", label: draft("Interest, on what you still owe", "ब्याज, बाकी रकम पर", "व्याज, बाकी रकमेवर"), quotes: [quotes.interest] },
  months: { kind: "stated", value: months, unit: "months", label: draft("Monthly instalments", "महीने की किस्तें", "महिन्याचे हप्ते"), quotes: [quotes.repayment] },
  instalment: { kind: "stated", value: instalment, unit: "rupees", label: draft("Each instalment", "हर किस्त", "प्रत्येक हप्ता"), quotes: [quotes.repayment] },
  totalRepaid: { kind: "stated", value: totalRepaid, unit: "rupees", label: draft("Total you repay", "कुल चुकाना है", "एकूण फेडायचे"), quotes: [quotes.repayment] },
  totalCost: {
    kind: "computed", value: totalCost, unit: "rupees", label: draft("Total cost of the loan", "लोन का कुल खर्च", "कर्जाचा एकूण खर्च"),
    formula: "total repaid - amount received", quotes: [quotes.repayment, quotes.fee],
  },
  yearlyCost: {
    kind: "computed", value: yearlyCost, unit: "percent_per_year", label: draft("Yearly cost including the fee, about", "फ़ीस मिलाकर साल का खर्च, लगभग", "फी धरून वर्षाचा खर्च, अंदाजे"),
    formula: "monthly internal rate of return x 12", quotes: [quotes.fee, quotes.repayment],
  },
  lateCharge: { kind: "stated", value: lateCharge, unit: "rupees", label: draft("Charge for each missed instalment", "हर चूकी किस्त पर चार्ज", "चुकलेल्या प्रत्येक हप्त्याचा चार्ज"), quotes: [quotes.late] },
  closePercent: { kind: "stated", value: closePercent, unit: "percent", label: draft("Early closure charge, on the principal you still owe", "जल्दी बंद करने का चार्ज, बाकी मूलधन पर", "कर्ज लवकर बंद करण्याचा चार्ज, बाकी मुद्दलावर"), quotes: [quotes.close] },
  coolingOffDays: { kind: "stated", value: coolingOffDays, unit: "days", label: draft("Days to cancel after the money arrives", "पैसे आने के बाद रद्द करने के दिन", "पैसे आल्यानंतर रद्द करण्यासाठी दिवस"), quotes: [quotes.coolingOff] },
} as const satisfies Record<string, Fact>;

const scripts = {
  "loan.guess": draft(
    `This loan is for ${rs(amount)}. How much do you think will reach your bank account?`,
    `ये लोन ${n(amount)} रुपये का है। आपके हिसाब से बैंक खाते में कितने पैसे आएँगे?`,
    `हे कर्ज ${n(amount)} रुपयांचं आहे. तुमच्या मते बँक खात्यात किती पैसे येतील?`,
  ),
  "loan.reveal_wrong": draft(
    `The loan is for ${rs(amount)}. But a ${rs(fee)} fee is cut first. So ${rs(received)} reaches you.`,
    `लोन ${n(amount)} रुपये का है। लेकिन ${n(fee)} रुपये की फ़ीस पहले ही कट जाएगी। इसलिए आपके खाते में ${n(received)} रुपये आएँगे।`,
    `कर्ज ${n(amount)} रुपयांचं आहे. पण ${n(fee)} रुपये फी आधीच कापली जाते. म्हणून तुमच्या खात्यात ${n(received)} रुपये येतील.`,
  ),
  "loan.reveal_right": draft(
    `That's right, ${rs(received)}. The ${rs(fee)} fee is cut first.`,
    `बिल्कुल सही, ${n(received)} रुपये। ${n(fee)} रुपये की फ़ीस पहले कट जाती है।`,
    `अगदी बरोबर, ${n(received)} रुपये. ${n(fee)} रुपये फी आधी कापली जाते.`,
  ),
  "loan.total": draft(
    `You'll pay ${rs(instalment)} every month for ${months} months. That's ${rs(totalRepaid)} in total.`,
    `आपको ${months} महीने तक हर महीने ${n(instalment)} रुपये देने होंगे। कुल मिलाकर ${n(totalRepaid)} रुपये।`,
    `तुम्हाला ${months} महिने दर महिन्याला ${n(instalment)} रुपये भरावे लागतील. एकूण ${n(totalRepaid)} रुपये.`,
  ),
  "loan.late": draft(
    `Each time you miss a payment date, ${rs(lateCharge)} is added.`,
    `हर बार किस्त की तारीख़ चूकने पर ${n(lateCharge)} रुपये और लगेंगे।`,
    `प्रत्येक वेळी हप्त्याची तारीख चुकली की ${n(lateCharge)} रुपये जास्त लागतील.`,
  ),
  "loan.close": draft(
    `If you close the loan early, you pay ${rs(percentOf(closePercent, 100))} on every ₹100 you still owe.`,
    `लोन जल्दी बंद करने पर, बाकी मूलधन के हर 100 रुपये पर ${n(percentOf(closePercent, 100))} रुपये देने होंगे।`,
    `कर्ज लवकर बंद केलं, तर उरलेल्या मुद्दलाच्या दर 100 रुपयांवर ${n(percentOf(closePercent, 100))} रुपये द्यावे लागतील.`,
  ),

  "loan.check1": draft(
    `Say you need the full ${rs(first.needed)} for a course fee. Will the money from this loan cover it?`,
    `मान लीजिए कोर्स की पूरी फ़ीस ${n(first.needed)} रुपये है। क्या इस लोन के पैसों से पूरी फ़ीस भर जाएगी?`,
    `समजा कोर्सची पूर्ण फी ${n(first.needed)} रुपये आहे. या कर्जाच्या पैशांत पूर्ण फी भरता येईल का?`,
  ),
  "loan.check1_followup": draft("How much will be short?", "कितने पैसे कम पड़ेंगे?", "किती पैसे कमी पडतील?"),
  "loan.check1_near_miss": draft(
    `That's what reaches you. You need ${rs(first.needed)}. How much will be short?`,
    `इतने पैसे तो खाते में आएँगे। आपको ${n(first.needed)} रुपये चाहिए। कितने कम पड़ेंगे?`,
    `एवढे पैसे तर खात्यात येतील. तुम्हाला ${n(first.needed)} रुपये हवे आहेत. किती कमी पडतील?`,
  ),
  "loan.check1_outage": draft(
    `Say you need the full ${rs(first.needed)} for a course fee. How much will be short?`,
    `मान लीजिए कोर्स की पूरी फ़ीस ${n(first.needed)} रुपये है। इस लोन के पैसों से फ़ीस भरें, तो कितने रुपये कम पड़ेंगे?`,
    `समजा कोर्सची पूर्ण फी ${n(first.needed)} रुपये आहे. या कर्जाच्या पैशांतून फी भरली, तर किती रुपये कमी पडतील?`,
  ),
  "loan.check1_mistake_full_amount": draft(
    `${rs(amount)} is the loan amount. ${rs(fee)} is cut first, so ${rs(received)} reaches you.`,
    `${n(amount)} रुपये लोन की रकम है। ${n(fee)} रुपये पहले कट जाते हैं, इसलिए आपके खाते में ${n(received)} रुपये आएँगे।`,
    `${n(amount)} रुपये ही कर्जाची रक्कम आहे. ${n(fee)} रुपये आधीच कापले जातात, म्हणून तुमच्या खात्यात ${n(received)} रुपये येतील.`,
  ),
  "loan.check1_reexplain": draft(
    `Think of it this way. The lender keeps ${rs(fee)} for itself and sends you the rest, ${rs(received)}. So a ${rs(first.needed)} bill would be ${rs(short.first)} short.`,
    `ऐसे समझिए। लोन देने वाली कंपनी ${n(fee)} रुपये अपने पास रख लेती है और बाकी ${n(received)} रुपये आपको भेजती है। यानी ${n(first.needed)} रुपये का बिल हो, तो ${n(short.first)} रुपये कम पड़ेंगे।`,
    `असं समजा. कर्ज देणारी कंपनी ${n(fee)} रुपये स्वतःकडे ठेवते आणि बाकीचे ${n(received)} रुपये तुम्हाला पाठवते. म्हणजे ${n(first.needed)} रुपयांचं बिल असेल, तर ${n(short.first)} रुपये कमी पडतील.`,
  ),
  "loan.check1_retry": draft(
    `Now say the course fee is ${rs(retry.needed)}. Will the money from this loan cover it?`,
    `अब मान लीजिए कोर्स की फ़ीस ${n(retry.needed)} रुपये है। क्या इस लोन के पैसों से पूरी फ़ीस भर जाएगी?`,
    `आता समजा कोर्सची फी ${n(retry.needed)} रुपये आहे. या कर्जाच्या पैशांत पूर्ण फी भरता येईल का?`,
  ),
  "loan.check1_retry_near_miss": draft(
    `That's what reaches you. You need ${rs(retry.needed)}. How much will be short?`,
    `इतने पैसे तो खाते में आएँगे। आपको ${n(retry.needed)} रुपये चाहिए। कितने कम पड़ेंगे?`,
    `एवढे पैसे तर खात्यात येतील. तुम्हाला ${n(retry.needed)} रुपये हवे आहेत. किती कमी पडतील?`,
  ),
  "loan.check1_retry_outage": draft(
    `Now say the course fee is ${rs(retry.needed)}. How much will be short?`,
    `अब मान लीजिए कोर्स की फ़ीस ${n(retry.needed)} रुपये है। इस लोन के पैसों से फ़ीस भरें, तो कितने रुपये कम पड़ेंगे?`,
    `आता समजा कोर्सची फी ${n(retry.needed)} रुपये आहे. या कर्जाच्या पैशांतून फी भरली, तर किती रुपये कमी पडतील?`,
  ),
  "loan.check1_retry_mistake_fee": draft(
    `${rs(fee)} is the fee that was cut. You need ${rs(retry.needed)} and ${rs(received)} reaches you, so you'd be ${rs(short.retry)} short.`,
    `${n(fee)} रुपये तो कटी हुई फ़ीस है। आपको ${n(retry.needed)} रुपये चाहिए और खाते में ${n(received)} रुपये आएँगे, इसलिए ${n(short.retry)} रुपये कम पड़ेंगे।`,
    `${n(fee)} रुपये ही कापलेली फी आहे. तुम्हाला ${n(retry.needed)} रुपये हवे आहेत आणि खात्यात ${n(received)} रुपये येतील, म्हणून ${n(short.retry)} रुपये कमी पडतील.`,
  ),
  "loan.check1_answer": draft(
    `You need ${rs(retry.needed)}, and ${rs(received)} reaches you. That's ${rs(short.retry)} short.`,
    `आपको ${n(retry.needed)} रुपये चाहिए और खाते में ${n(received)} रुपये आएँगे। यानी ${n(short.retry)} रुपये कम पड़ेंगे।`,
    `तुम्हाला ${n(retry.needed)} रुपये हवे आहेत आणि खात्यात ${n(received)} रुपये येतील. म्हणजे ${n(short.retry)} रुपये कमी पडतील.`,
  ),

  "loan.check2": draft(
    "Suppose you miss two instalments. How much extra will you pay in charges?",
    "मान लीजिए आप दो किस्तें समय पर नहीं दे पाए। चार्ज के कितने पैसे और लगेंगे?",
    "समजा तुमचे दोन हप्ते वेळेवर भरले गेले नाहीत. जास्तीचे किती रुपये चार्ज लागतील?",
  ),
  "loan.check2_mistake_one_charge": draft(
    `That's the charge for one. Two missed instalments cost ${rs(charges.first)} extra.`,
    `ये तो एक किस्त का चार्ज है। दो किस्तें चूकने पर ${n(charges.first)} रुपये और लगेंगे।`,
    `हा तर एका हप्त्याचा चार्ज आहे. दोन हप्ते चुकले, तर ${n(charges.first)} रुपये जास्त लागतील.`,
  ),
  "loan.check2_mistake_instalments": draft(
    `Those are the two instalments, which you still owe. The extra charge is ${rs(charges.first)}.`,
    `ये तो वो दो किस्तें हैं, जो आपको देनी ही हैं। अलग से चार्ज ${n(charges.first)} रुपये है।`,
    `हे तर ते दोन हप्ते आहेत, जे तुम्हाला भरायचेच आहेत. वेगळा चार्ज ${n(charges.first)} रुपये आहे.`,
  ),
  "loan.check2_reexplain": draft(
    `Count the dates you miss. Every missed date has its own ${rs(lateCharge)} charge. Miss one, and it's ${rs(lateCharge)}. Miss two, and it's ${rs(charges.first)}.`,
    `जितनी तारीख़ें चूकेंगी, उतनी बार चार्ज लगेगा। हर बार ${n(lateCharge)} रुपये। एक चूकी तो ${n(lateCharge)} रुपये, दो चूकीं तो ${n(charges.first)} रुपये।`,
    `जितक्या तारखा चुकतील, तितक्या वेळा चार्ज लागेल. प्रत्येक वेळी ${n(lateCharge)} रुपये. एक चुकली तर ${n(lateCharge)} रुपये, दोन चुकल्या तर ${n(charges.first)} रुपये.`,
  ),
  "loan.check2_retry": draft(
    "Now suppose you miss three instalments. How much extra will you pay in charges?",
    "अब मान लीजिए आप तीन किस्तें समय पर नहीं दे पाए। चार्ज के कितने पैसे और लगेंगे?",
    "आता समजा तुमचे तीन हप्ते वेळेवर भरले गेले नाहीत. जास्तीचे किती रुपये चार्ज लागतील?",
  ),
  "loan.check2_retry_mistake_one_charge": draft(
    `That's the charge for one. Three missed instalments cost ${rs(charges.retry)} extra.`,
    `ये तो एक किस्त का चार्ज है। तीन किस्तें चूकने पर ${n(charges.retry)} रुपये और लगेंगे।`,
    `हा तर एका हप्त्याचा चार्ज आहे. तीन हप्ते चुकले, तर ${n(charges.retry)} रुपये जास्त लागतील.`,
  ),
  "loan.check2_retry_mistake_two_charges": draft(
    `That's the charge for two. Three missed instalments cost ${rs(charges.retry)} extra.`,
    `ये तो दो किस्तों का चार्ज है। तीन किस्तें चूकने पर ${n(charges.retry)} रुपये और लगेंगे।`,
    `हा तर दोन हप्त्यांचा चार्ज आहे. तीन हप्ते चुकले, तर ${n(charges.retry)} रुपये जास्त लागतील.`,
  ),
  "loan.check2_retry_mistake_instalments": draft(
    `Those are the three instalments, which you still owe. The extra charge is ${rs(charges.retry)}.`,
    `ये तो वो तीन किस्तें हैं, जो आपको देनी ही हैं। अलग से चार्ज ${n(charges.retry)} रुपये है।`,
    `हे तर ते तीन हप्ते आहेत, जे तुम्हाला भरायचेच आहेत. वेगळा चार्ज ${n(charges.retry)} रुपये आहे.`,
  ),
  "loan.check2_answer": draft(
    `Three missed instalments, at ${rs(lateCharge)} each, cost ${rs(charges.retry)} extra.`,
    `तीन किस्तें चूकीं, हर एक पर ${n(lateCharge)} रुपये। यानी ${n(charges.retry)} रुपये और लगेंगे।`,
    `तीन हप्ते चुकले, प्रत्येकाचे ${n(lateCharge)} रुपये. म्हणजे ${n(charges.retry)} रुपये जास्त लागतील.`,
  ),
} as const satisfies Record<string, Script>;

type Key = keyof typeof scripts;

/** 2% of ₹76,400 would hide a wrong shortfall, so ₹75,000 is not close enough. "About 76 thousand" is. */
const gaps = [{ amount: received, rupees: 500 }];

const shortFirst: AmountQuestion<Key> = {
  question: "loan.check1_followup",
  topic: { kind: "course_fee", loan: amount, fee, arrives: received, needed: first.needed, asksCover: true },
  truth: short.first,
  acceptedAmounts: [short.first],
  gaps,
  quotedAmounts: [first.needed],
  nearMissAmounts: [received],
  nearMissReply: "loan.check1_near_miss",
  knownMistakes: [{ amount, reply: "loan.check1_mistake_full_amount" }],
  rubric: null,
};

const shortRetry: AmountQuestion<Key> = {
  question: "loan.check1_followup",
  topic: { kind: "course_fee", loan: amount, fee, arrives: received, needed: retry.needed, asksCover: true },
  truth: short.retry,
  acceptedAmounts: [short.retry],
  gaps,
  quotedAmounts: [retry.needed],
  nearMissAmounts: [received],
  nearMissReply: "loan.check1_retry_near_miss",
  knownMistakes: [{ amount: fee, reply: "loan.check1_retry_mistake_fee" }],
  rubric: null,
};

const check1Rubric = (needed: number) =>
  `The person explains that the loan money will not cover ${rs(needed)} because a fee is deducted before payment, or because less than ${rs(needed)} reaches their bank account. ` +
  `A bare "no", or "no" without that reason, does not match. Saying the loan covers ${rs(needed)} does not match.`;

const check1First: CheckVersion<Key> = {
  ...shortFirst,
  kind: "situation",
  question: "loan.check1",
  acceptedAmounts: [short.first, received],
  nearMissAmounts: [],
  nearMissReply: null,
  expectedYesNo: "no",
  rubric: check1Rubric(first.needed),
  followUp: shortFirst,
  prismOutage: { ...shortFirst, question: "loan.check1_outage" },
};

const check1Retry: CheckVersion<Key> = {
  ...shortRetry,
  kind: "situation",
  question: "loan.check1_retry",
  expectedYesNo: "no",
  rubric: check1Rubric(retry.needed),
  followUp: shortRetry,
  prismOutage: { ...shortRetry, question: "loan.check1_retry_outage" },
};

const disbursal = { loan: amount, fee, arrives: received };

const chargesFirst: AmountQuestion<Key> = {
  question: "loan.check2",
  topic: { kind: "late_charge", charge: lateCharge, missed: first.missed, instalment, disbursal },
  truth: charges.first,
  acceptedAmounts: [charges.first],
  quotedAmounts: [],
  nearMissAmounts: [],
  nearMissReply: null,
  knownMistakes: [
    { amount: lateCharge, reply: "loan.check2_mistake_one_charge" },
    { amount: missedInstalments.first, reply: "loan.check2_mistake_instalments" },
  ],
  rubric: null,
};

const chargesRetry: AmountQuestion<Key> = {
  question: "loan.check2_retry",
  topic: { kind: "late_charge", charge: lateCharge, missed: retry.missed, instalment, disbursal },
  truth: charges.retry,
  acceptedAmounts: [charges.retry],
  quotedAmounts: [],
  nearMissAmounts: [],
  nearMissReply: null,
  knownMistakes: [
    { amount: lateCharge, reply: "loan.check2_retry_mistake_one_charge" },
    { amount: charges.first, reply: "loan.check2_retry_mistake_two_charges" },
    { amount: missedInstalments.retry, reply: "loan.check2_retry_mistake_instalments" },
  ],
  rubric: null,
};

const amountCheck = (question: AmountQuestion<Key>): CheckVersion<Key> => ({
  ...question,
  kind: "amount",
  expectedYesNo: null,
  rubric: "The person says that the late charge is added separately for every missed instalment. Saying it is charged only once does not match.",
  followUp: question,
  prismOutage: question,
});

const say = (en: string, hi: string, mr: string): Localized => ({ en, hi, mr });
const point = (at: Pointer["at"], words: string, mark: Pointer["mark"], note: string | Localized) => pointAt(terms, at, words, mark, note);

const cutFirst = say("Cut first", "पहले कटेगी", "आधीच कापतात");
const seeLoan = point(n(amount), "Rs. 80,000", "underline", say("The loan", "लोन", "कर्ज"));
const seeFee = point(n(fee), "Rs. 3,600", "circle", cutFirst);
const seeReceived = point(n(received), "Rs. 76,400", "circle", `${n(amount)} − ${n(fee)} = ${n(received)}`);
const seeInstalments = (at: Pointer["at"]) => point(at, "Rs. 5,258 each", "underline", say("You owe these anyway", "ये तो देनी ही हैं", "हे तर भरायचेच आहेत"));
const seeOneCharge = (at: Pointer["at"]) => point(at, "Rs. 500", "circle", say("For one missed date", "एक तारीख़ चूकने पर", "एक तारीख चुकल्यास"));
const everyMiss = say("Every time", "हर बार", "प्रत्येक वेळी");
const seeCharges = (missed: number) =>
  point(n(missed * lateCharge), "for every instalment not received", "underline", `${missed} × ${n(lateCharge)} = ${n(missed * lateCharge)}`);
const theCharge = say("charge for one", "एक किस्त का चार्ज", "एका हप्त्याचा चार्ज");

const pointers: Partial<Record<Key, readonly Pointer[]>> = {
  "loan.guess": [seeLoan],
  "loan.reveal_wrong": [seeLoan, seeFee, seeReceived],
  "loan.reveal_right": [seeReceived, seeFee],
  "loan.total": [
    point(n(instalment), "Rs. 5,258 each", "underline", say("Every month", "हर महीने", "दर महिन्याला")),
    point(n(totalRepaid), "Rs. 94,644", "circle", `${months} × ${n(instalment)} = ${n(totalRepaid)}`),
  ],
  "loan.late": [
    point(say("miss a payment date", "तारीख़ चूकने", "तारीख चुकली"), "not received by its due date", "underline", everyMiss),
    point(n(lateCharge), "Rs. 500", "circle", `+ ${n(lateCharge)}`),
  ],
  "loan.close": [
    point(say("close the loan early", "जल्दी बंद", "लवकर बंद"), "repays the loan in full before the end of the term", "underline", say("Closing early", "जल्दी बंद करना", "लवकर बंद करणे")),
    point(say("you pay", "हर 100", "दर 100"), "4% of the outstanding principal", "circle", say("₹4 on every ₹100", "हर 100 पर 4 रुपये", "दर 100 वर 4 रुपये")),
  ],
  "loan.check1_mistake_full_amount": [seeLoan, seeFee, seeReceived],
  "loan.check1_reexplain": [
    point(n(fee), "Rs. 3,600", "circle", say("The lender keeps this", "ये कंपनी रखती है", "हे कंपनी ठेवते")),
    point(n(received), "Rs. 76,400", "circle", say("This reaches you", "ये आपको मिलेंगे", "हे तुम्हाला मिळतील")),
  ],
  "loan.check1_retry_mistake_fee": [seeFee, seeReceived],
  "loan.check1_answer": [seeReceived],
  "loan.check2_mistake_one_charge": [seeOneCharge(theCharge), seeCharges(first.missed)],
  "loan.check2_mistake_instalments": [seeInstalments(say("two instalments", "दो किस्तें", "दोन हप्ते")), seeCharges(first.missed)],
  "loan.check2_reexplain": [
    point(say("Every missed date", "उतनी बार", "तितक्या वेळा"), "for every instalment", "underline", everyMiss),
    point(n(charges.first), "Rs. 500", "circle", `${first.missed} × ${n(lateCharge)} = ${n(charges.first)}`),
  ],
  "loan.check2_retry_mistake_one_charge": [seeOneCharge(theCharge), seeCharges(retry.missed)],
  "loan.check2_retry_mistake_two_charges": [seeCharges(retry.missed)],
  "loan.check2_retry_mistake_instalments": [seeInstalments(say("three instalments", "तीन किस्तें", "तीन हप्ते")), seeCharges(retry.missed)],
  "loan.check2_answer": [seeCharges(retry.missed)],
};

export const loanFixture = {
  id,
  terms,
  facts,
  scripts,
  pointers,
  steps: [
    { id: "guess", kind: "guess", question: "loan.guess", truth: received, quotedAmounts: [amount] },
    { id: "reveal", kind: "reveal", right: "loan.reveal_right", wrong: "loan.reveal_wrong", quotes: [quotes.amount, quotes.fee] },
    { id: "explain_total", kind: "explain", script: "loan.total", quotes: [quotes.repayment] },
    { id: "explain_late", kind: "explain", script: "loan.late", quotes: [quotes.late] },
    { id: "explain_close", kind: "explain", script: "loan.close", quotes: [quotes.close] },
    {
      id: "check1", kind: "check", first: check1First, retry: check1Retry,
      reexplain: "loan.check1_reexplain", finalAnswer: "loan.check1_answer", quotes: [quotes.fee],
    },
    {
      id: "check2", kind: "check", first: amountCheck(chargesFirst), retry: amountCheck(chargesRetry),
      reexplain: "loan.check2_reexplain", finalAnswer: "loan.check2_answer", quotes: [quotes.late],
    },
  ],
  headlines: {
    expected_more: draft(
      "You expected {difference} more than you'll get. Now you know before signing.",
      "आपने जितना सोचा था, उससे {difference} कम मिलेंगे। अब साइन करने से पहले आपको ये पता है।",
      "तुम्हाला वाटलं होतं त्यापेक्षा {difference} कमी मिळतील. आता सही करण्याआधी तुम्हाला हे माहीत आहे.",
    ),
    expected_less: draft(
      "You expected {difference} less than you'll get. Now you know before signing.",
      "आपने जितना सोचा था, उससे {difference} ज़्यादा मिलेंगे। अब साइन करने से पहले आपको ये पता है।",
      "तुम्हाला वाटलं होतं त्यापेक्षा {difference} जास्त मिळतील. आता सही करण्याआधी तुम्हाला हे माहीत आहे.",
    ),
    right: draft(
      `You read this one correctly. This loan costs you ${rs(totalCost)} in total.`,
      `आपने इसे सही समझा। इस लोन का कुल खर्च ${n(totalCost)} रुपये है।`,
      `तुम्हाला हे बरोबर समजलं. या कर्जाचा एकूण खर्च ${n(totalCost)} रुपये आहे.`,
    ),
    no_number: draft(
      `This loan costs you ${rs(totalCost)} in total.`,
      `इस लोन का कुल खर्च ${n(totalCost)} रुपये है।`,
      `या कर्जाचा एकूण खर्च ${n(totalCost)} रुपये आहे.`,
    ),
  },
} as const satisfies ServerFixture<Key>;

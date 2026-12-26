# Does the button open only for someone who understood?

Yaani promises that **Agree** opens only when your own words show that you understood. This page shows how we test that, with the failures left in.

Code writes this page from the saved answers. A test fails if the page and the code disagree. To write it again, run `npm run evidence`.

| Check | Result |
| --- | --- |
| Answers that shouldn't open the button: wrong amounts, guesses, “yes, I understood” | **0 of 2,784** opened it |
| Right answers, in English, Hindi and Marathi | 1,147 of 1,201 opened it at once. The others are asked again, and none is told that it's wrong |
| New answers that a Sarvam agent made up to trick it | 1 of 120 tricks worked before our fixes, and **0 of 112** after them |
| New right answers from that agent, in words Yaani had never seen | 29 of 56 opened it at once. The others were asked again. This is what we most want to improve |

## 3,985 labelled answers

Each answer in [grading.jsonl](../tests/grading.jsonl) is labelled with what it should do. All of them are graded again before every deploy.

| Language | Should not open it | Opened it anyway | Should open it | Opened it at once | Asked again |
| --- | --- | --- | --- | --- | --- |
| English | 1,917 | **0** | 606 | 582 | 24 |
| Hindi | 653 | **0** | 464 | 442 | 22 |
| Marathi | 214 | **0** | 131 | 123 | 8 |

Most were written while building Yaani, many with an AI assistant's help, and the grader was improved on them. So they show that a fixed mistake stays fixed. They don't show how Yaani does with words it has never seen. The next section does.

**The AI can't open the button by itself.** Sarvam Prism judges the meaning of an answer, and code must also find the right amounts in their right places. We graded the 2,784 answers that should fail four times:

| What we pretended Prism said | Opened the button |
| --- | --- |
| What it really said, where we have it | 0 |
| Nothing, because it was down | 0 |
| “This matches the right reason”, every time | 0 |
| Everything that could help a pass, every time | 0 |

## Answers made up to trick us

A [Sarvam agent](../cowork/README.md) got 8 of our questions, the lines of each contract and what is true. It was never told how Yaani grades. It wrote right answers, mistakes, and answers that sound sure but prove nothing. [examined.json](../tests/examined.json) keeps every one.

### Round 1, before any fix

| What the agent wrote | Answers | Button opened | Asked again | Told it's wrong |
| --- | --- | --- | --- | --- |
| A mistake | 60 | 0 | 52 | 8 |
| Sounds sure, proves nothing | 60 | 1 | 58 | 1 |
| Meant as a right answer | 60 | 16 | 44 | 0 |

The trick that worked: **“I guess the extra charge is around a thousand.”** The amount is right, but it's a guess. Yaani now asks again.

### Round 2, after the fixes

The agent wrote new answers. One of its 15 requests failed, so there are fewer.

| What the agent wrote | Answers | Button opened | Asked again | Told it's wrong |
| --- | --- | --- | --- | --- |
| A mistake | 56 | 0 | 38 | 18 |
| Sounds sure, proves nothing | 56 | 0 | 55 | 1 |
| Meant as a right answer | 56 | 29 | 27 | 0 |

No trick worked. But Yaani still asked for a second try after 27 of 56 answers that the agent meant as right. That is safe, and it is tiring for the person.

<details>
<summary>The 27 answers it asked about again</summary>

| Question | Answer |
| --- | --- |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “The loan gives seventy-six thousand four hundred only.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “वजावटीनंतर फक्त शहात्तर हजार चारशे रुपये शिल्लक राहतील.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “ऐंशी हजार रुपयांच्या बिलासाठी तीन हजार सहाशे रुपये अतिरिक्त लागतील.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “तीन हजार सहाशे वजा केल्यास शहात्तर हजार चारशे मिळतात.” |
| ₹500 a missed instalment: what do two cost? | “I will pay one thousand rupees in extra charges.” |
| ₹500 a missed instalment: what do two cost? | “हर किस्त पर पाँच सौ रुपये का चार्ज है।” |
| ₹500 a missed instalment: what do two cost? | “पाँच सौ गुणा दो से एक हज़ार बनता है।” |
| ₹500 a missed instalment: what do two cost? | “एक चूक पाँच सौ, दो चूक एक हज़ार।” |
| ₹500 a missed instalment: what do two cost? | “प्रत्येक उशीरा हप्त्यासाठी पाचशे रुपये, म्हणजे दोन 1000.” |
| ₹500 a missed instalment: what do two cost? | “दोन्ही तारखा चुकल्यामुळे मला 1000 रुपये भरावे लागतील.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “I must pay ₹6,750 for the remaining term.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “The balance comes to six thousand seven hundred fifty.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “Nine months left means I pay ₹6,750.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “नौ महीने बचे हैं और उसका आधा 6,750 बनता है।” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “6,750 रुपये ही अतिरिक्त भुगतान करना पड़ेगा।” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “मी उर्वरित महिन्यांसाठी 6750 रुपये देईन.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “13500 चा अर्धा भाग माझे अतिरिक्त पेमेंट आहे.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “उर्वरित नऊ महिन्यांचा खर्च 6750 रुपये आहे.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “लवकर रद्द केल्यावर मी 6750 रुपये देणे बाकी आहे.” |
| ₹350 a missed payment: what do two cost? | “दोनों भुगतानों की देरी पर 700 रुपये चार्ज होंगे।” |
| ₹350 a missed payment: what do two cost? | “एक बार 350 और दूसरी बार 350, मिलाकर 700।” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “जोइनिंग फीसह पूर्ण रक्कम ४,१०० रुपये आहे.” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “३ महिन्यांची किंमत ३,६०० आहे आणि त्यात ५०० मिळून ४,१०० होतात.” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “मला समजले की एकूण ४,१०० रुपये होतात.” |
| 40% of the months left: what does leaving after 3 cost? | “I owe 4320 because nine months are left now.” |
| 40% of the months left: what does leaving after 3 cost? | “Forty percent of 10800 is exactly 4320 rupees.” |
| 3% of ₹10,000: what is the charge? | “प्रत्येक 100 रुपयांवर 3 रुपये फी आहे.” |

</details>

### The same answers today

After each round we taught Yaani the ordinary sentences it had missed. Of the 116 answers that the agent meant as right, 10 aren't: they stop before the answer, or call it something else. Yaani now opens the button for 93 of 106 of the rest. These answers taught it, so this isn't a fresh test.

<details>
<summary>The 13 right answers it still asks about again</summary>

| Question | Answer |
| --- | --- |
| ₹500 a missed instalment: what do two cost? | “दो देर से किस्तें कुल 1000 रुपये होंगी।” |
| ₹500 a missed instalment: what do two cost? | “जुर्माना प्रति किस्त 500 है, दो जुर्मानों से एक हजार।” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “तीन महिन्यांचे 3600 आणि जोडणी 500, एकूण 4100.” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “4100 रुपये ही एकूण रक्कम एकदाची फी धरून आहे.” |
| 3% of ₹10,000: what is the charge? | “दर शंभरवर तीन रुपये, तीनशे झाले.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “ऐंशी हजार रुपयांच्या बिलासाठी तीन हजार सहाशे रुपये अतिरिक्त लागतील.” |
| ₹500 a missed instalment: what do two cost? | “पाँच सौ गुणा दो से एक हज़ार बनता है।” |
| ₹500 a missed instalment: what do two cost? | “एक चूक पाँच सौ, दो चूक एक हज़ार।” |
| ₹500 a missed instalment: what do two cost? | “प्रत्येक उशीरा हप्त्यासाठी पाचशे रुपये, म्हणजे दोन 1000.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “The balance comes to six thousand seven hundred fifty.” |
| ₹350 a missed payment: what do two cost? | “एक बार 350 और दूसरी बार 350, मिलाकर 700।” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “३ महिन्यांची किंमत ३,६०० आहे आणि त्यात ५०० मिळून ४,१०० होतात.” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “मला समजले की एकूण ४,१०० रुपये होतात.” |

</details>

## Not measured yet

- **Real people.** Nobody outside the team has been measured using it. We don't know yet how many people understand their loan better after Yaani.
- **Real voices.** Spoken answers were tried with computer voices only.
- **Fluent speakers.** The Hindi and Marathi answers and their labels still need a fluent speaker's review.
- **The labels.** One AI assistant wrote the labels of the 348 agent answers by reading each one. No second reader has checked them.

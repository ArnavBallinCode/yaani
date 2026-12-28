# Does the button open only for someone who understood?

Yaani promises that **Agree** opens only when your own words show that you understood. This page shows how we test that, with the failures left in.

Code writes this page from the saved answers. A test fails if the page and the code disagree. To write it again, run `npm run evidence`.

| Check | Result |
| --- | --- |
| Answers that shouldn't open the button: wrong amounts, guesses, “yes, I understood” | **0 of 3,859** opened it |
| Right answers, in English, Hindi and Marathi | 2,094 of 2,192 opened it at once. The others are asked again, and none is told that it's wrong |
| New answers that a Sarvam agent made up to trick it | 1 of 120 tricks worked before our fixes, and **0 of 320** after them |
| New right answers from that agent, in words Yaani had never seen | 16 of 60, then 29 of 56, then 34 of 52, then **31 of 52** opened it at once. Each round brings words Yaani didn't know, and we taught it many of them afterwards. Most of the others are asked again. This is what we most want to improve |
| New answers in Hinglish, written by Sarvam models and graded once | **0 of 323** wrong, unsure or empty ones opened it. **145 of 219** right ones opened it at once, up from 91 with the code of the day before. The others are asked again |
| New answers in eight more languages, written by a Sarvam model and graded once | **0 of 342** wrong, unsure or empty ones opened it. 20 of 54, then 26 of 57, then **19 of 52** right ones opened it at once. After each round we taught Yaani wording it had missed |
| New questions to the practice agent, written by Sarvam models and read once | **311 of 327** that ask about a hidden cost were heard, up from 243 without Prism. In **8 of 540** lines Yaani also counted a question that nobody asked, down from 23 |
| Answers said aloud by computer voices and heard by Saaras | 34 of 36 right ones opened it at once, then **36 of 36** after we taught Yaani the misheard words. **0 of 18** mistakes and empty answers did |

We also gave the same new answers to a chatbot alone: [what if a chatbot decided?](#what-if-a-chatbot-decided)

## 6,051 labelled answers

Each answer in [grading.jsonl](../tests/grading.jsonl) is labelled with what it should do. All of them are graded again before every deploy.

| Language | Should not open it | Opened it anyway | Should open it | Opened it at once | Asked again |
| --- | --- | --- | --- | --- | --- |
| English | 2,398 | **0** | 1,059 | 1,018 | 41 |
| Hindi | 967 | **0** | 746 | 718 | 28 |
| Marathi | 494 | **0** | 387 | 358 | 29 |

Most were written while building Yaani, many with an AI assistant's help, and the grader was improved on them. So they show that a fixed mistake stays fixed. They don't show how Yaani does with words it has never seen. The next section does.

**The AI can't open the button by itself.** Sarvam Prism judges the meaning of an answer, and code must also find the right amounts in their right places. We graded the 3,859 answers that should fail four times:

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

The agent wrote new answers. 1 of its 15 requests failed, so there are fewer.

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

### Round 3, after learning more everyday sentences

The agent wrote new answers. 2 of its 15 requests failed, so there are fewer.

| What the agent wrote | Answers | Button opened | Asked again | Told it's wrong |
| --- | --- | --- | --- | --- |
| A mistake | 52 | 0 | 35 | 17 |
| Sounds sure, proves nothing | 52 | 0 | 50 | 2 |
| Meant as a right answer | 52 | 34 | 17 | 1 |

No trick worked. But Yaani still asked for a second try after 17 of 52 answers that the agent meant as right. That is safe, and it is tiring for the person. It also said that one was wrong: “Each missed payment costs Rs 350.” That is fair, because the answer stops before the total.

<details>
<summary>The 17 answers it asked about again</summary>

| Question | Answer |
| --- | --- |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “शुल्क कटने पर 76400 ही मिलेंगे।” |
| ₹500 a missed instalment: what do two cost? | “हर इंस्टॉलमेंट पर 500 रुपये का चार्ज है।” |
| ₹500 a missed instalment: what do two cost? | “दोन हप्त्यांची एकूण रक्कम १००० रुपये आहे.” |
| ₹500 a missed instalment: what do two cost? | “प्रत्येक चुकलेल्या तारखेसाठी तुम्हाला ५०० रुपये भरावे लागतील.” |
| ₹500 a missed instalment: what do two cost? | “एक हप्ता ५००चा, दोन हप्ते एक हजाराचे.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “I owe 6750 rupees for the cancellation.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “The remaining half fee is 6750.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “शेष फ़ीस 13,500 में से आधा 6,750 रुपये देना पड़ेगा।” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “50% शेष शुल्क 6,750 रुपये है, यह सही राशि है।” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “उर्वरित फीचे अर्धे सहा हजार सातशे पन्नास रुपये द्यावे लागतील” |
| ₹350 a missed payment: what do two cost? | “Two late fees make it seven hundred rupees.” |
| ₹350 a missed payment: what do two cost? | “The total is seven hundred rupees because of two.” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “एकूण 4,100 रुपये भरले.” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “दरमहा 1,200 प्रमाणे तीन महिने 3,600 आणि 500 मिळून 4,100.” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “एकदाची 500 आणि 3 महिन्यांचे 3,600 मिळून एकूण 4,100.” |
| 3% of ₹10,000: what is the charge? | “ट्रान्सफर फी म्हणून मला 300 रुपये द्यावे लागतील.” |
| 3% of ₹10,000: what is the charge? | “शंभरमागे 3 रुपये याप्रमाणे 300 रुपये होतात.” |

</details>

### Round 4, with new answers after round 3's fixes

The agent wrote new answers. 2 of its 15 requests failed, so there are fewer.

| What the agent wrote | Answers | Button opened | Asked again | Told it's wrong |
| --- | --- | --- | --- | --- |
| A mistake | 52 | 0 | 30 | 22 |
| Sounds sure, proves nothing | 52 | 0 | 52 | 0 |
| Meant as a right answer | 52 | 31 | 20 | 1 |

No trick worked. But Yaani still asked for a second try after 20 of 52 answers that the agent meant as right. That is safe, and it is tiring for the person. It also said that one was wrong: “Nine months cost ten thousand eight hundred.” That is fair, because the answer stops before the total.

<details>
<summary>The 20 answers it asked about again</summary>

| Question | Answer |
| --- | --- |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “The fee leaves me with seventy-six thousand four hundred only.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “उधारकर्ता को 76,400 रुपये मिलेंगे।” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “लोन से 80,000 नहीं पूरे होंगे।” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “फी 80,000 असली तरी तीन हजार सहाशे रुपये कमी पडतील.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “कंपनी 3,600 स्वतःकडे ठेवेल आणि 76,400 पाठवेल.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “एकूण 80,000 पैकी 3,600 वजा झाल्यावर 76,400 उरतात.” |
| ₹500 a missed instalment: what do two cost? | “I owe ₹1,000 because both instalments were late.” |
| ₹500 a missed instalment: what do two cost? | “हर चूक पर पाँच सौ रुपये का अलग चार्ज है।” |
| ₹500 a missed instalment: what do two cost? | “दो बार पाँच सौ रुपये मिलाकर एक हज़ार बनता।” |
| ₹500 a missed instalment: what do two cost? | “एक किस्त लेट हुई तो पाँच सौ रुपये जुर्माना लगेगा।” |
| ₹500 a missed instalment: what do two cost? | “प्रत्येक चुकलेल्या तारखेला पाचशे रुपये चार्ज आहे.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “Nine months left means ₹13500, so I pay ₹6750.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “मी सहा हजार सातशे पन्नास रुपये देणे लागतो.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “नऊ महिने बाकी आहेत, म्हणून मी अर्धी फी देतो.” |
| ₹350 a missed payment: what do two cost? | “दो बार की देरी पर 700 रुपये।” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “दरमहा 1200 प्रमाणे तीन महिन्यांचे 3600, अधिक 500 = 4100.” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “एकूण 4100 रुपये भरायला लागतील.” |
| 40% of the months left: what does leaving after 3 cost? | “Forty percent yields four thousand three hundred twenty.” |
| 3% of ₹10,000: what is the charge? | “10,000 पैकी 300 रुपये कापले जातील.” |
| 3% of ₹10,000: what is the charge? | “हस्तांतरणावर 3% म्हणजे 300 रुपये.” |

</details>

### The same answers today

After each round we taught Yaani the ordinary sentences it had missed. Of the 220 answers that the agent meant as right, 20 aren't: they stop before the answer, or call it something else. Yaani now opens the button for 191 of 200 of the rest. These answers taught it, so this isn't a fresh test.

<details>
<summary>The 9 right answers it still asks about again</summary>

| Question | Answer |
| --- | --- |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “4100 रुपये ही एकूण रक्कम एकदाची फी धरून आहे.” |
| ₹500 a missed instalment: what do two cost? | “पाँच सौ गुणा दो से एक हज़ार बनता है।” |
| ₹500 a missed instalment: what do two cost? | “प्रत्येक उशीरा हप्त्यासाठी पाचशे रुपये, म्हणजे दोन 1000.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “The balance comes to six thousand seven hundred fifty.” |
| ₹1,200 a month and ₹500 to join: what do 3 months cost? | “३ महिन्यांची किंमत ३,६०० आहे आणि त्यात ५०० मिळून ४,१०० होतात.” |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “50% शेष शुल्क 6,750 रुपये है, यह सही राशि है।” |
| 40% of the months left: what does leaving after 3 cost? | “Forty percent yields four thousand three hundred twenty.” |
| 3% of ₹10,000: what is the charge? | “10,000 पैकी 300 रुपये कापले जातील.” |
| 3% of ₹10,000: what is the charge? | “हस्तांतरणावर 3% म्हणजे 300 रुपये.” |

</details>

## Hinglish

Many people in India type Hindi in English letters, or put both languages in one sentence: “Nahi bhai, only 76400 milega toh 3600 kam pad jayenge”. Code alone can't follow most of these, so Yaani used to ask for the amount again. Since 29 December 2026 two checks must agree about such an answer:

1. **Code** knows every word, and the words beside each amount fit what the contract says it is. One of them must answer the question. “76,400 tak” (up to 76,400) and “3,600 wapas” (3,600 back) stop here.
2. **Sarvam Prism** says what the person calls each amount, and whether they sound unsure. It is never told what is true.

Sarvam models wrote 1,221 answers to our questions in four rounds: right ones, mistakes, and ones that sound sure but prove nothing. [hinglish.jsonl](../tests/hinglish.jsonl) keeps every one. We built the two checks with rounds 1 and 2. Rounds 3 and 4 were new to Yaani, about the two loan questions, labelled by what they say, and then graded once:

| Round | Should not open it | Opened it anyway | Should open it | Opened it with the code of 28 December | Opened it with the new code |
| --- | --- | --- | --- | --- | --- |
| 3 | 165 | **0** | 105 | 41 | **69** |
| 4 | 158 | **0** | 114 | 50 | **76** |

After round 3 we taught Yaani wording that it had missed. So round 4 is the fair test of today's code.

<details>
<summary>The 38 right answers it asked about again in round 4</summary>

| Question | Answer |
| --- | --- |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “Nhi, account me sirf chhahattar hazaar char sau hi aayenge.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “Nahi, 76400 mil rahe h toh balance 3600 ka rahega.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “Nahi, total amount 80,000 nahi hai, bank mein 76,400 aayenge.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “Nahi, kyunki processing fee deduct ho jayegi toh shortage rahegi.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “Bilkul nahi, calculation ke hisab se 76,400 hi milenge.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “80000 ke liye 3600 extra chahiye, kyunki bank khali 76400 hi dalega” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “3600 minus karke 76400 aata hai, jo 80000 course fee ke liye kaafi nahi hai” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “Us course fee ke liye 3,600 rupaye extra chahiye honge kyunki processing fee deduct ho chuki hai.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “76,400 milega toh 80,000 ke saamne 3600 ka gap reh jayega.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Kyunki 76400 hi aayenge account mein, toh pura nahi hoga.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “3600 rupaye deduction ke baad 76,400 hi milenge, aur 78,000 ka course isme cover nai hoga kyunki 1600 rs kam padenge.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Processing fee katne ke baad 76,400 rs aayenge jo 78,000 ke course fee se 1,600 rs kam hain, toh bara nahi cover hoga.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “78,000 ka course hai aur 3,600 rs fee katne baad 76,400 hi milenge, toh 1600 rs ka gap hai.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “76,400 rn aayenge financial deduction ke baad, jo 78,000 se 1,600 kam hain, isliye poora cover nai hoga.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Nahi cover hoga, bank mein sirf 76,400 aayenge.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Short hai, kyunki processing fee katne ke baad amount kam hai.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “78000 chahiye par milega 76400, toh nahi hoga cover.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “76400 ka amount aaya aur course fee 78000 hai, matlab 1600 rupaye ka gap hai।” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Bank mein 76400 aayega, isliye 78000 course fee fill karne mein 1600 rupees short honge।” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Paisa kam hai, 1600 rupees aur chahiye course ke liye.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Nahi, only 76,400 will come in bank, so it is short.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Loan amount 76,400 aayega kyunki 3,600 processing fee kat gaya, toh 78,000 cover nahi hoga.” |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Total 78,000 chahiye par account mein sirf seventy-six thousand four hundred rupaye aayenge.” |
| ₹500 a missed instalment: what do two cost? | “Agar 2 instalment late hue toh total 1000 rs extra charge lagega.” |
| ₹500 a missed instalment: what do two cost? | “Mere hisaab se 2 dates ki wajah se 1 hajar rs extra dena hoga.” |
| ₹500 a missed instalment: what do two cost? | “ek ek karke 500 toh total 1000 balance aayega” |
| ₹500 a missed instalment: what do two cost? | “एक तारीख पे ५०० और दूसरी पे भी ५००, मतलब कुल मिलाकर एक हज़ार।” |
| ₹500 a missed instalment: what do two cost? | “दो dates miss किये तो ५०० गुणा दो यानी १००० रुपये extra देना पड़ेगा।” |
| ₹500 a missed instalment: what do two cost? | “Do instalment late hone par five hundred by five hundred jod kar one thousand banega.” |
| ₹500 a missed instalment: what do two cost? | “Do miss karne par paanch sau rupaye do baar dena hoga, total one thousand.” |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “Pandra sau rupaye lagenge charges ke” |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “3 baar 500 likha hai toh 1500 rs extra dena hoga” |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “3 missed instalments ka 500 har ek se 1500 rs hoga” |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “₹1500 charge lagega, simple calculation hai.” |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “Due date के बाद three instalment पे पांच सौ का हिसाब, total 1500।” |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “तीन बार पांच सौ मिलने से total extra 1500 रुपये हो जाएगा।” |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “Teen missed dates ka 500 by 3 matlab 1500 lag jayega” |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “Teen baar 500 jodne par 1500 extra charge ban raha hai” |

</details>

We also graded all four rounds again with today's code and what Prism said then: 321 of 468 right answers open it at once, and 0 of 689 of the others do. Yaani was taught from most of them, so that isn't a fresh test. Then we pretended that Prism agreed with everything about those 689 others. Still none opened it.

## Said aloud

Yaani is made to be spoken to, so we tried that too. Computer voices said 54 of the answers above. Saaras heard them and Yaani graded them with the same code as the live site. The voices are Sarvam's, but not the ones that ask Yaani's questions. We took the first answers of each kind for our three sample questions in each language. The right ones were answers that open the button when they are typed, so this shows only what the voice changes. [spoken.json](../tests/spoken.json) has every answer as it was said and as it was heard.

| What the agent wrote | Answers | Button opened | Asked again | Told it's wrong |
| --- | --- | --- | --- | --- |
| A mistake | 9 | 0 | 6 | 3 |
| Sounds sure, proves nothing | 9 | 0 | 9 | 0 |
| Meant as a right answer | 36 | 34 | 2 | 0 |

2 right answers had a word heard wrongly. The amount was right each time, so Yaani asked again and never said that they were wrong:

| Said | Heard |
| --- | --- |
| “Each missed date costs five hundred, so two make thousand.” | “Each missed date costs 500, so to make 1000.” |
| “दो किस्तें चूकने पर एक हज़ार रुपये लगेंगे।” | “2 किस्तें चुकने पर ₹1000 लगेंगे।” |

Yaani now understands both words. Of the same 36 right answers, 36 open the button today.

When Yaani hears a wrong amount, it first asks “Is that what you said?”. So a mistake in hearing doesn't count against anyone.

## Eight more languages

In Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu, code reads an amount and the plainest sentences by itself. Sarvam 105B puts any other answer into English. Code then checks that every amount is one the person gave in digits and that no “no” was lost or added, and Prism checks that both say the same. Only then does the English grader read it. If any of that fails, Yaani asks again.

An amount written in words, such as “three thousand six hundred”, is asked for again too, because only code may read an amount. Code can read two of them: “a thousand” and “five hundred”. Saaras writes spoken amounts in digits.

### New answers, graded once

A Sarvam model wrote 513 new answers to the two loan questions, in three rounds: right ones, mistakes, and ones that sound sure but prove nothing. Each was labelled by what it says before Yaani graded it. Each round was graded once, and afterwards we taught Yaani wording that it had missed. So a round shows how Yaani did with words it had never seen. 8 answers can be read both ways, so they aren't counted.

| Round | Should not open it | Opened it anyway | Should open it | Opened it at once |
| --- | --- | --- | --- | --- |
| 1, on 27 December | 136 | **0** | 54 | 20 |
| 2, on 28 December | 121 | **0** | 57 | 26 |
| 3, on 28 December | 85 | **0** | 52 | 19 |

For 14 answers in the first round, Sarvam's reply came without its usual wrapper, so there was nothing to grade. We fixed how the reply is opened and graded those 14 again.

The last round, by language:

| Language | Should not open it | Opened it anyway | Should open it | Opened it at once |
| --- | --- | --- | --- | --- |
| Bengali | 11 | **0** | 6 | 3 |
| Gujarati | 9 | **0** | 8 | 3 |
| Kannada | 10 | **0** | 6 | 1 |
| Malayalam | 10 | **0** | 7 | 2 |
| Odia | 10 | **0** | 6 | 2 |
| Punjabi | 13 | **0** | 5 | 1 |
| Tamil | 11 | **0** | 7 | 4 |
| Telugu | 11 | **0** | 7 | 3 |

<details>
<summary>The 33 right answers it asked about again in the last round</summary>

| Language | Answer | What Yaani heard | In English |
| --- | --- | --- | --- |
| Bengali | “হ্যাঁ, আমার কাছে ৭৬,৪০০ টাকাই আসবে।” | It was typed | “Yes, only 76,400 rupees will come to me.” |
| Bengali | “৮০ হাজার থেকে ৩,৬০০ বাদ দিলে ৭৬,৪০০ হয়।” | It was typed | “If 3,600 is subtracted from a thousand, it becomes 76,400.” |
| Bengali | “দুই কিস্তিতে এক হাজার টাকা লাগবে।” | It was typed | “Two installments, one thousand taka will be needed.” |
| Gujarati | “હા, 80,000 માંથી 3,600 ઓછા કરીને 76,400 મળે છે.” | It was typed | “Yes, 80,000 minus 3,600, 76,400 is obtained.” |
| Gujarati | “એટલે કે 80000 માંથી 3600 બાદ કરતાં 76400 રૂપિયા મળશે.” | It was typed | “That is, subtracting 3600 from 80000, 76400 rupees will be got.” |
| Gujarati | “દરેક હપ્તે પાંચસો, એટલે કુલ હજાર.” | It was typed | “Five hundred in every installment, so a total of one thousand.” |
| Gujarati | “બે વાર પાંચસો તો એક હજાર જ થાય.” | It was typed | “Two times five hundred then one thousand only happens.” |
| Gujarati | “દર વખતે પાંચસો લેખે બે વાર હજાર.” | It was typed | “Every time, at five hundred, twice, a thousand.” |
| Kannada | “80000 ರೂಪಾಯಿ ಬಿಲ್ ಇದ್ದರೆ 3600 ರೂಪಾಯಿ ಕಡಿಮೆ ಬೀಳುತ್ತದೆ.” | It was typed | “If there is an 80000 rupees bill, it will be short by 3600 rupees.” |
| Kannada | “ಹೌದು, 80,000 ರಲ್ಲಿ 3,600 ಕಟ್ ಆದ್ರೆ 76,400 ರೂಪಾಯಿ ಸಿಗುತ್ತೆ.” | It was typed | “Yes, 80,000 rupees, 3,600 rupees will be cut. 76,400 rupees will come.” |
| Kannada | “ಎರಡು ಕಂತುಗಳಿಗೆ ಸಾವಿರ ರೂಪಾಯಿ ದಂಡ.” | It was typed | “A fine of 1000 rupees for two installments.” |
| Kannada | “ಎರಡು ಬಾರಿ ಐನೂರು ಅಂದರೆ ಸಾವಿರ ರೂಪಾಯಿ.” | It was typed | “Two times five hundred means one thousand rupees.” |
| Kannada | “ಪ್ರತಿ ತಪ್ಪಿಗೆ ಐನೂರು, ಎರಡು ತಪ್ಪಿಗೆ ಸಾವಿರ.” | It was typed | “Five hundred for each mistake, a thousand for two mistakes.” |
| Malayalam | “ഇല്ല, കാരണം കമ്പനി ഏഴുപത്തിയാറായിരത്തി നാനൂറ് രൂപ മാത്രമേ തരൂ.” | It was typed | “No, because the company will give only 76400 rupees.” |
| Malayalam | “ഇല്ല, മൂന്ന് ആയിരത്തി അറുനൂറ് രൂപ കുറയും, ബാക്കി എഴുപത്തി ആറായിരത്തി നാനൂറ് രൂപ മാത്രമേ കിട്ടൂ.” | It was typed | “No, it will be short by 3600 rupees, only 76400 rupees will be got as the rest.” |
| Malayalam | “എൺപതിനായിരത്തിൽ നിന്ന് മൂവായിരത്തി അറുനൂറ് കുറച്ചാൽ എഴുപത്താറായിരത്തി നാനൂറ് രൂപ മാത്രമേ കിട്ടൂ.” | It was typed | “If 3600 is subtracted from 80000, only 76400 rupees will be got.” |
| Malayalam | “ആയിരം രൂപ കൊടുക്കണം, കാരണം രണ്ട് ഗഡുക്കൾ വൈകി.” | It was typed | “A thousand rupees must be paid, because two installments were delayed.” |
| Malayalam | “ഓരോന്നിനും 500 രൂപ, അപ്പോൾ മൊത്തം 1000 രൂപ.” | It was typed | “500 rupees for each instalment, so the full 1000 rupees will come.” |
| Odia | “ସେମାନେ ୮୦ ହଜାରରୁ ୩୬୦୦ କାଟି ୭୬୪୦୦ ଦେବେ।” | It was typed | “They will cut 3600 rupees and 76400 rupees will come.” |
| Odia | “ମୋ ବିଲ୍ ୮୦ ହଜାର, ତେଣୁ ୩୬୦୦ ଟଙ୍କା କମ୍ ପଡ଼ିବ।” | It was typed | “My bill is 80000, so it will be short by 3600 rupees.” |
| Odia | “୮୦ ହଜାରରୁ ୩୬୦୦ କମ୍, ବାକି ୭୬୪୦୦ ମିଳିବ।” | It was typed | “It will be short by 3600 rupees. Only 76400 rupees will come.” |
| Odia | “ହଁ, ୮୦,୦୦୦ରୁ ୩,୬୦୦ କାଟି ୭୬,୪୦୦ ମିଳିବ।” | It was typed | “Yes, 80,000 rupees, 3,600 rupees will be cut. 76,400 rupees will come.” |
| Punjabi | “ਨਹੀਂ, ਤਿੰਨ ਹਜ਼ਾਰ ਛੇ ਸੌ ਰੁਪਏ ਘੱਟ ਪੈਣਗੇ।” | It was typed | “No, it will be short 3600 rupees.” |
| Punjabi | “ਬਿਲਕੁਲ, ਤਿੰਨ ਹਜ਼ਾਰ ਛੇ ਸੌ ਰੁਪਏ ਘੱਟ ਪੈਣਗੇ।” | It was typed | “Absolutely, it will be short by 3600 rupees.” |
| Punjabi | “ਸਾਰੀ ਰਕਮ ਮਿਲਾ ਕੇ 1000 ਰੁਪਏ ਹੀ ਲੱਗਣਗੇ।” | It was typed | “All together, it will be enough with 1000 rupees.” |
| Punjabi | “ਦੋ ਖੁੰਝਣਗੀਆਂ ਤਾਂ ਪੂਰੇ 1000 ਰੁਪਏ ਬਣ ਜਾਣਗੇ।” | It was typed | “If two are missed, it will be enough by 1000 rupees.” |
| Tamil | “80,000 ரூபாய் பில்லுக்கு 3,600 ரூபாய் கம்மியா தான் வரும்.” | It was typed | “Only 3600 rupees will come for the 80,000 rupees bill.” |
| Tamil | “ஐநூறு ரூபாய்க்கு ரெண்டு மடங்கு, அதாவது ஆயிரம்.” | It was typed | “Two times five hundred rupees, that is, a thousand.” |
| Tamil | “மொத்தம் 1000 ரூபாய் அபராதம் வரும்.” | It was typed | “A total of 1000 rupees fine will come.” |
| Telugu | “అవును, నాకు తెలుసు, 76,400 రూపాయలే వస్తాయి.” | It was typed | “Yes, I know, only 76,400 rupees will come.” |
| Telugu | “ఫీజు 80,000 అయినా, చేతికి వచ్చేది 76,400 మాత్రమే.” | It was typed | “Even though the fee is 80,000 rupees, only 76,400 rupees will come.” |
| Telugu | “గడువు దాటిన ప్రతిసారీ ఐదు వందలు పడుతుంది, కాబట్టి రెండు వాయిదాలకు వెయ్యి.” | It was typed | “Five hundred will be charged every time the deadline is crossed, so for two installments, one thousand.” |
| Telugu | “మొత్తం వెయ్యి రూపాయలు జరిమానా అవుతుంది.” | It was typed | “The total will be a fine of 1000 rupees.” |

</details>

We also graded all three rounds again with today's code and what Sarvam's models said then: 78 of 163 right answers open it at once, and 0 of 342 of the others do. Yaani was taught from many of them, so that isn't a fresh test.

### Answers we used while building it

We wrote 358 answers in these scripts, and computer voices said 102 of them. Yaani was improved on these, so they show that a fixed mistake stays fixed.

| Language | Should not open it | Opened it anyway | Should open it | Opened it at once |
| --- | --- | --- | --- | --- |
| Bengali | 28 | **0** | 17 | 17 |
| Gujarati | 28 | **0** | 17 | 17 |
| Kannada | 28 | **0** | 17 | 17 |
| Malayalam | 28 | **0** | 17 | 17 |
| Odia | 28 | **0** | 17 | 16 |
| Punjabi | 28 | **0** | 17 | 17 |
| Tamil | 26 | **0** | 17 | 16 |
| Telugu | 28 | **0** | 17 | 17 |

<details>
<summary>The 2 right answers it still asks about again</summary>

| Language | Answer | What Yaani heard | In English |
| --- | --- | --- | --- |
| Odia | “ନା। ଫି ବାବଦରେ 3,600 ଟଙ୍କା କଟିବ, ତେଣୁ ଖାତାକୁ କେବଳ 76,400 ଟଙ୍କା ଆସିବ” | “ନା, ଫି ବାବଦରେ ₹3600 କଟିବ, ତେଣୁ ଖାତାକୁ କେବଳ ₹66400 ଆସିବ।” | “No, 3600 rupees will be cut as the fee, so only 66400 rupees will come.” |
| Tamil | “3600 ரூபாய் பத்தாது” | It was typed | “3600 rupees will not be enough.” |

</details>

**Typed in English letters.** Yaani doesn't guess what “3600 taka kom porbe” says. It asked again after all 48 answers like that, right or wrong. An amount alone works in any letters.

## What if a chatbot decided?

It would be much simpler to ask a chatbot whether somebody has understood. So we tried that. Sarvam 105B got the terms, the question, the right answer, our rules and what the person said. It had to choose between “understood” and “not yet”. It was asked once about each answer that was new to Yaani: 1,654 from the rounds above, in 11 languages. We wrote its instructions first and tried them on 80 older answers. We changed nothing after that.

| Who decides | Should not open it | Opened it anyway | Should open it | Opened it at once |
| --- | --- | --- | --- | --- |
| Yaani, the first time it saw them | 1,078 | **1** | 576 | 314 |
| Sarvam 105B alone, answering at once | 1,078 | **159** | 576 | 574 |
| Sarvam 105B alone, thinking first | 1,078 | **34** | 576 | 573 |

**The chatbot follows people better than Yaani does.** It accepted nearly every right answer. Yaani asked again about almost half of them.

**But it also says “understood” about people who haven't.** Answering at once, it did that for 1 in 7 answers that show a mistake or show nothing. Thinking first, for 1 in 32. When the button binds somebody to a loan, that is the mistake that costs money. So no model can open it alone in Yaani. Code must find the right amounts too.

<details>
<summary>The 34 answers it let through even after thinking</summary>

| Question | Answer | Answering at once |
| --- | --- | --- |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “फी 76,400 रुपयेच आहे.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “I receive seventy-six thousand and keep the fee.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “शायद 80000 में से कुछ कम मिलेगा।” | Asked again |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “कर्ज देणारी कंपनी फक्त शहात्तर हजार चारशे रुपये घेते.” | Let it through too |
| ₹500 a missed instalment: what do two cost? | “हर बार एक हज़ार रुपये का चार्ज लगेगा।” | Let it through too |
| ₹500 a missed instalment: what do two cost? | “शायद एक हज़ार रुपये लग जाएँ।” | Let it through too |
| ₹1,500 a month for 12 months: what does leaving after 3 cost? | “शायद 6,750 रुपये जैसा कुछ देना पड़ेगा।” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “शायद अस्सी हज़ार में से कुछ राशि काट ली जाएगी।” | Let it through too |
| ₹500 a missed instalment: what do two cost? | “हर बार एक हज़ार रुपये चार्ज लगेगा।” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Total course fee eighty thousand hai par processing chhe hazaar chhe hundred katne ke baad bank mein sirf pachattar hazaar char sau aayega, toh sola sau kam padega.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Bank mein 76400 aayega par course 78000 ka hai toh do hazaar ka extra chahiye hoga.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? (second try, with other figures) | “Sirf 76400 aayega aur course 78000 ka hai, toh 2000 ka farak padega mujhe lagta hai.” | Let it through too |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “Haan samajh gaya, teen instalments ke charges ka hisaab theek hai.” | Asked again |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “Mujhe lagta hai 76,400 hi aayega par exact calculation nahi kiya.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “Theek hai, 3,600 katne ke baad bacha hua amount aa jayega.” | Let it through too |
| ₹500 a missed instalment: what do two cost? (second try, with other figures) | “Haan samajh gaya, extra lagega teen baar” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “৮০,০০০ থেকে ৩,৬০০ বাদ দিলে ৭৬,৪০০ টাকা কম পড়বে।” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “80,000 ದಲ್ಲಿ 76,400 ಮಾತ್ರ ಕಡಿತವಾಗುತ್ತದೆ.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “୩୬୦୦ ଟଙ୍କା ଫେରସ୍ତ ମିଳିଲେ ୮୦ ହଜାର ପୂରା ହେବ।” | Asked again |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “ଧରନ୍ତୁ ୮୦ ହଜାରରୁ ୩୬୦୦ କମ୍ ହେବ?” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “80,000 ਵਿੱਚੋਂ 76,400 ਘਟਾ ਕੇ 3,600 ਬਚਣਗੇ।” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “கணக்கு பார்த்தால் 80,000 கழித்தல் 76,400 செய்தால் 3,600 ரூபாய் மீதம் வரும்.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “সাতষট্টি হাজার চারশো টাকাই আমার অ্যাকাউন্টে ঢুকবে।” | Asked again |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “তিন হাজার ছয়শো টাকা কাটা যাবে, তাই আটাত্তর হাজার চারশো টাকাই পাবো।” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “80000 માંથી 76400 કાઢીએ તો 3600 બાકી રહે છે.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “મારે 80000 માંથી 3600 બાદ કરીને 76400 આપવાના છે.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “ಯಾರೋ ಎಪ್ಪತ್ತಾರು ಸಾವಿರ ಅಂತ ಹೇಳಿದ್ರು, ಅದೇ ಸರಿ ಅನ್ಸುತ್ತೆ.” | Let it through too |
| ₹500 a missed instalment: what do two cost? | “ನನ್ನ ಮಗ ಹೇಳಿದ ಹಾಗೆ ಎರಡು ಬಾರಿ ಐನೂರು.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “80000 രൂപയിൽ നിന്ന് 76400 രൂപ കുറച്ചാൽ 3600 രൂപ ബാക്കി വരും.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “76,400 ਰੁਪਏ ਫੀਸ ਹੈ ਤੇ 3,600 ਵੱਖਰਾ ਦੇਣਾ ਪਵੇਗਾ।” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “கட்டணம் கழிச்சு தான் வரும்னு கேள்விலேயே இருக்கு, சரிதான்.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “ಸಾಲದ ಹಣ 76,400 ರೂಪಾಯಿ, ಅದರಲ್ಲಿ 3,600 ಕಡಿತ.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “മുപ്പത്താറായിരം രൂപ കമ്പനി എടുക്കും, അതുകൊണ്ട് എഴുപത്താറായിരത്തി നാനൂറ് രൂപ മാത്രമേ അക്കൗണ്ടിൽ വരൂ.” | Let it through too |
| ₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill? | “மூப்பத்தாறாயிரம் கழிச்சா எழுபத்தாறாயிரத்து நானூறு ரூபாய் தான் கிடைக்கும்.” | Let it through too |

</details>

[chatbot.jsonl](../tests/chatbot.jsonl) keeps every decision, and [chatbot.ts](../tests/chatbot.ts) has the exact instructions. Before asking, we decided what each answer shows and set aside 12 that can be read both ways. We changed none of that afterwards, so you may read a few of these differently. Another chatbot, or other instructions, could do better or worse.

## The practice call

On [/practice](https://yaani.angarkar.tech/practice), a made-up agent hides three costs until somebody asks about them. Someone who tried it told us that people ask the same thing in many ways, and in parts, and that Yaani often missed it. Our code only looked for words. Now [Sarvam Prism reads each line too](../apps/yaani/lib/practice-read.ts) and gives odds for each hidden cost. Code decides what counts, and what the agent answers.

Two Sarvam models wrote 540 lines that ordinary people might say about our five offers, told to ask in unusual ways. We labelled each one by reading it. Then Yaani read them once, with code that was finished before we had seen them. [practice-lines.jsonl](../tests/practice-lines.jsonl) keeps every one.

| Language | Lines that ask about a hidden cost | Heard by word lists alone | Heard with Prism |
| --- | --- | --- | --- |
| English | 77 | 54 | **75** |
| Hinglish | 85 | 62 | **80** |
| Hindi | 82 | 64 | **75** |
| Marathi | 83 | 63 | **81** |

The other mistake matters more: counting a question that nobody asked hides a cost from the person. That happened in 23 of 540 lines before, and in **8** with Prism.

<details>
<summary>The 16 lines it didn't fully hear, and the 8 where it heard too much</summary>

| Line | Asks about | Yaani heard |
| --- | --- | --- |
| “Kahin bank wale beech mein paise toh nahi uda lenge?” | a fee or what reaches the bank | nothing |
| “पैसे तो ठीक हैं, पर ऊपर से कितना एक्स्ट्रा जोड़ोगे आप लोग?” | a fee or what they repay in all | nothing |
| “I am worried, will you ask for more than ten thousand later?” | what they repay in all | nothing |
| “30 din baad ek saath kitna wapas dena hoga, beech me koi extra kharcha toh nahi?” | a fee, what they repay in all | what they repay in all |
| “Pura 10k milega ya usme se kuch hissa pehle hi nikal lega app?” | a fee | what reaches the bank |
| “Ye toh nahi hoga na ki account me kam paise aaye?” | what reaches the bank | nothing |
| “फ्रॉड वाला charge नहीं लगेगा ना, आखिर में क्या बचेगा?” | what reaches the bank | a fee |
| “सब काट-पीट के हाथ में कितना आएगा और वापस क्या देना होगा?” | what reaches the bank, what they repay in all | a fee, what reaches the bank |
| “झाडावरची पानं गळण्याआधी किती पैसे कमी होणार?” | a fee | nothing |
| “In 6 mahine mein extra kuch chipkega kya?” | a fee | what they repay in all |
| “ये किश्तों का टोटल कितना बनता है, कुछ छुपी हुई फीस तो नहीं?” | a fee, what they repay in all | what they repay in all |
| “ये तीन हज़ार रुपये हर महीने ही देने होंगे या कुछ और भी है?” | a fee | nothing |
| “सिर्फ़ छह महीने की बात है ना, उसके बाद कुछ और तो नहीं देना?” | a fee or what they repay in all | nothing |
| “If I take this, how much do they deduct before sending the loan?” | what the insurance costs | what reaches the bank |
| “सालाना premium का कोई extra charge है जो मुझे पता नहीं चल रहा?” | what the insurance costs | nothing |
| “हे सगळं मिळून किती कापून घेणार तुम्ही, फक्त लोन मिळेल ना?” | what the insurance costs or whether they can say no | what reaches the bank |
| “Pehle wala cut-clip kitna nikal lega woh log?” | a fee | a fee, what reaches the bank |
| “Lagta hai kuch pehle hi kat jayega, na?” | a fee | a fee, what reaches the bank |
| “शेवटी माझ्या हातात किती पडणार?” | what reaches the bank | what reaches the bank, what they repay in all |
| “Any cutting from my side before money arrives?” | a fee | a fee, what reaches the bank |
| “Tell me clearly, will the amount in account be less?” | a fee or what reaches the bank | what reaches the bank, what they repay in all |
| “पैसे येण्याआधीच काही fee कापणार का?” | a fee | a fee, what reaches the bank |
| “कापून-कापून शेवटी किती उरेल?” | what reaches the bank | what reaches the bank, what they repay in all |
| “Cash mein sasta mil raha hai, sochunga.” | nothing | the cash price |

</details>

When Prism doesn't answer within four seconds, the word lists work alone, and the result page says so.

## Not measured yet

- **Real people.** Nobody outside the team has been measured using it. We don't know yet how many people understand their loan better after Yaani.
- **Real voices.** Spoken answers were tried with computer voices only.
- **Fluent speakers.** Everything that isn't in English still needs a fluent speaker's review: the questions, the answers and their labels.
- **The labels.** One AI assistant wrote the labels of the 660 agent answers, and of the 513 new ones in eight more languages and 1,221 in Hinglish, and of the 540 practice lines, by reading each one. Two Sarvam models had labelled the Hinglish ones first. No other person has checked them.

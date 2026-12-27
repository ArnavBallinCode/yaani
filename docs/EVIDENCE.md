# Does the button open only for someone who understood?

Yaani promises that **Agree** opens only when your own words show that you understood. This page shows how we test that, with the failures left in.

Code writes this page from the saved answers. A test fails if the page and the code disagree. To write it again, run `npm run evidence`.

| Check | Result |
| --- | --- |
| Answers that shouldn't open the button: wrong amounts, guesses, “yes, I understood” | **0 of 3,859** opened it |
| Right answers, in English, Hindi and Marathi | 2,094 of 2,192 opened it at once. The others are asked again, and none is told that it's wrong |
| New answers that a Sarvam agent made up to trick it | 1 of 120 tricks worked before our fixes, and **0 of 320** after them |
| New right answers from that agent, in words Yaani had never seen | 16 of 60, then 29 of 56, then 34 of 52, then **31 of 52** opened it at once. Each round brings words Yaani didn't know, and we taught it many of them afterwards. Most of the others are asked again. This is what we most want to improve |
| New answers in eight more languages, written by a Sarvam model and graded once | **0 of 136** wrong, unsure or empty ones opened it, and 20 of 54 right ones opened it at once |
| Answers said aloud by computer voices and heard by Saaras | 34 of 36 right ones opened it at once, then **36 of 36** after we taught Yaani the misheard words. **0 of 18** mistakes and empty answers did |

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

In Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu, code reads an amount and the plainest sentences by itself. Sarvam 105B puts any other answer into English. Code then checks that no number and no “no” was lost or added, and Prism checks that both say the same. Only then does the English grader read it. If any of that fails, Yaani asks again.

### New answers, graded once

When this was finished, a Sarvam model wrote 193 new answers to the two loan questions: right ones, mistakes, and ones that sound sure but prove nothing. We labelled them by reading each one and graded them once. For 14 of them Sarvam's reply came without its usual wrapper, so there was nothing to grade. We fixed how the reply is opened and graded those 14 again. 3 can be read both ways, so they aren't counted.

| Language | Should not open it | Opened it anyway | Should open it | Opened it at once |
| --- | --- | --- | --- | --- |
| Bengali | 15 | **0** | 8 | 4 |
| Gujarati | 18 | **0** | 5 | 3 |
| Kannada | 17 | **0** | 7 | 2 |
| Malayalam | 17 | **0** | 7 | 3 |
| Odia | 18 | **0** | 7 | 3 |
| Punjabi | 19 | **0** | 4 | 0 |
| Tamil | 16 | **0** | 8 | 1 |
| Telugu | 16 | **0** | 8 | 4 |

<details>
<summary>The 34 right answers it asked about again</summary>

| Language | Answer | What Yaani heard | In English |
| --- | --- | --- | --- |
| Bengali | “পুরো ৮০,০০০ টাকা থেকেই ৩,৬০০ টাকা প্রসেসিং ফি কাটা যাবে।” | It was typed | “3,600 rupees will be cut as the fee.” |
| Bengali | “৩,৬০০ টাকা বাদ দিলে আমার কাছে ৭৬,৪০০ টাকা থাকবে।” | It was typed | “3,600 rupees will be cut. 76,400 rupees will be left over.” |
| Bengali | “৩,৬০০ টাকা কেটে নিলে ৮০,০০০ টাকার বিল মেটানো যাবে না।” | It was typed | “3,600 rupees will be cut. The full fee of 80,000 rupees cannot be paid.” |
| Bengali | “দুইবার দেরি হলে ১০০০ টাকা চার্জ আসবে।” | It was typed | “If it is late two times, a charge of 1000 rupees will come.” |
| Gujarati | “હા, 80,000 માંથી 3,600 કાપીને 76,400 જ મળશે.” | It was typed | “Yes, 3,600 rupees will be cut as the fee and only 76,400 rupees will come.” |
| Gujarati | “બે વાર ચૂકીએ તો 1000 રૂપિયા ચાર્જ થશે” | It was typed | “If we miss it two times, a charge of 1000 rupees will happen.” |
| Kannada | “ಹೌದು, 3600 ರೂಪಾಯಿ ಕಟ್ ಆಗುತ್ತೆ.” | It was typed | “Yes, 3600 rupees will be cut.” |
| Kannada | “80,000 ರಲ್ಲಿ 3,600 ಕಳೆದರೆ 76,400 ಬರುತ್ತದೆ.” | It was typed | “If 3,600 is subtracted from 80,000, 76,400 will come.” |
| Kannada | “ಎರಡು ಕಂತುಗಳಿಗೆ ಸಾವಿರ ರೂಪಾಯಿ ದಂಡ ಕಟ್ಟಬೇಕು.” | It was typed | “A fine of thousand rupees must be paid for two installments.” |
| Kannada | “ಎರಡೂ ಕಂತು ತಡವಾದರೆ 1000 ರೂಪಾಯಿ ಕಟ್ಟಬೇಕು.” | It was typed | “If both instalments are late, 1000 rupees must be paid.” |
| Kannada | “ಪ್ರತಿ ತಪ್ಪಿಗೆ 500 ರೂಪಾಯಿ, ಎರಡಕ್ಕೆ 1000 ರೂಪಾಯಿ.” | It was typed | “500 rupees for each mistake, 1000 rupees for two.” |
| Malayalam | “3600 രൂപ കമ്പനി വെട്ടിക്കും, 80000 തികയില്ല.” | It was typed | “3600 rupees the company will cut, it will not be enough by 80000.” |
| Malayalam | “ആയിരം രൂപയാണ് പിഴ വരുന്നത്.” | It was typed | “The fine is coming to a thousand rupees.” |
| Malayalam | “500 രൂപ വെച്ച് രണ്ട് തവണ പിഴ 1000 ആകും.” | It was typed | “1000 rupees will be cut for two instalments. 1000 rupees will be cut.” |
| Malayalam | “ഓരോ ഗഡുവിനും 500 രൂപ വെച്ച് 1000 രൂപ കൊടുക്കണം.” | It was typed | “500 rupees for each instalment must be paid.” |
| Odia | “ହଁ, ୮୦,୦୦୦ ରୁ ୩,୬୦୦ କମିଲେ ୭୬,୪୦୦ ମିଳିବ।” | It was typed | “Yes, 80,000 minus 3,600, 76,400 will come.” |
| Odia | “୮୦ ହଜାରରୁ ୩୬୦୦ କଟିଲେ ୭୬୪୦୦ ରହିବ।” | It was typed | “3600 rupees will be cut. 76400 rupees will be left over.” |
| Odia | “୩,୬୦୦ କଟିବ, ତେଣୁ ୮୦ ହଜାରରେ ବିଲ୍ ସରିବନି।” | It was typed | “3,600 rupees will be cut, so the bill will not end in a thousand.” |
| Odia | “ପ୍ରତି ଗଡ଼ିବା ପାଇଁ 500 ଟଙ୍କା ହିସାବରେ ଦୁଇଥର 1000 ଟଙ୍କା” | It was typed | “1000 rupees for two instalments.” |
| Punjabi | “ਸਿਰਫ਼ 3,600 ਰੁਪਏ ਹੀ ਕੱਟੇ ਜਾਣਗੇ, ਬਾਕੀ ਸਭ ਮਿਲ ਜਾਵੇਗਾ।” | It was typed | “Only 3,600 rupees will be cut, everything else will be received.” |
| Punjabi | “ਹਾਂ, 3600 ਕੱਟ ਕੇ 76400 ਮਿਲਣਗੇ।” | It was typed | “Yes, I understood. 3600 rupees will be cut. 76400 rupees will come.” |
| Punjabi | “ਬਾਕੀ ਬਚਦੇ ਛਿਹੱਤਰ ਹਜ਼ਾਰ ਚਾਰ ਸੌ ਰੁਪਏ ਮਿਲਣਗੇ।” | It was typed | “The remaining seventy-six thousand four hundred rupees will be received.” |
| Punjabi | “ਜੇ ਦੋ ਵਾਰ ਲੇਟ ਹੋਇਆ, ਤਾਂ 1000 ਰੁਪਏ ਹੋਣਗੇ।” | It was typed | “If it is late two times, there will be 1000 rupees.” |
| Tamil | “இல்லை, 80,000 ரூபாயில் 3,600 போக 76,400 தான் வரும்.” | It was typed | “No, 76,400 rupees will come.” |
| Tamil | “மூவாயிரத்து அறுநூறு கழித்தால் எழுபத்தாறாயிரத்து நானூறு ரூபாய் தான் கிடைக்கும்.” | It was typed | “Only 76400 rupees will be obtained if 3600 is subtracted.” |
| Tamil | “கட்டணம் 80,000, ஆனால் கைக்கு 76,400 மட்டுமே வரும்.” | It was typed | “The full fee of 80,000 can be paid, but only 76,400 rupees will come into the account.” |
| Tamil | “3600 ரூபாய் கழிக்கப்பட்ட பிறகு 76400 ரூபாய் தான் மிஞ்சும்.” | It was typed | “After 3600 rupees will be cut, only 76400 rupees will be left over.” |
| Tamil | “ஒவ்வொரு தவணைக்கும் ஐநூறு ரூபாய் வீதம் ஆயிரமாகும்.” | It was typed | “For each installment, it is five hundred rupees, so it will be a thousand.” |
| Tamil | “500 ரூபாய்க்கு இரண்டு மடங்கு, அதாவது 1000 ரூபாய்.” | It was typed | “1000 rupees for two instalments.” |
| Tamil | “தவணை இரண்டுக்கு 1000 ரூபாய் அபராதம் வரும்.” | It was typed | “A fine of 1000 rupees will come for instalment two.” |
| Telugu | “80,000 బిల్లుకు 3600 రూపాయలు తక్కువ పడతాయి.” | It was typed | “It will not be short by 3600 rupees for the bill of 80,000.” |
| Telugu | “3600 రూపాయలు కట్ అయ్యాక 76400 మిగులుతాయి.” | It was typed | “3600 rupees will be cut. 76400 rupees will be left over.” |
| Telugu | “500 x 2 అంటే 1000 రూపాయలు అవుతుంది.” | It was typed | – |
| Telugu | “రెండు ఆలస్యాలకు కలిపి 1000 రూపాయలు జరిమానా.” | It was typed | “For two delays combined, 1000 rupees penalty.” |

</details>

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

## Not measured yet

- **Real people.** Nobody outside the team has been measured using it. We don't know yet how many people understand their loan better after Yaani.
- **Real voices.** Spoken answers were tried with computer voices only.
- **Fluent speakers.** Everything that isn't in English still needs a fluent speaker's review: the questions, the answers and their labels.
- **The labels.** One AI assistant wrote the labels of the 660 agent answers by reading each one. No second reader has checked them.

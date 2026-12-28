# Yaani specification

Status: being built. Grading, sessions, voice and tokens work.

Related: [BRD.md](BRD.md) for goals and scope.

## 1. What must work

On a fictional ₹80,000 loan page, a person guesses that ₹80,000 will reach their bank. Yaani tells them it is ₹76,400, highlights the fee line and explains it in Hindi or English. It then checks their understanding with a real-life question, and only then unlocks the button.

## 2. Loan flow (P0)

One idea per screen, no login, under 90 seconds.

| Step | What happens |
|---|---|
| 1. Page | "Udaan Sample Finance" offers ₹80,000 over 18 months. The Agree button is locked. |
| 2. Language | Hindi, English, Marathi or one of [eight more](#eight-more-languages). This tap also unlocks audio on phones. |
| 3. Guess | "How much do you think will reach your bank account?" Any answer moves on. |
| 4. Reveal | The real amount, with the fee line highlighted. |
| 5. Explain | Three short points, each spoken with its line highlighted: total to repay, missed instalment, early closure. |
| 6. Check 1 | "Say you need the full ₹80,000 for a course fee. Will the money from this loan cover it?" |
| 7. Check 2 | "Suppose you miss two instalments. How much extra will you pay in charges?" The answer is ₹1,000. |
| 8. If wrong | Strike out the words that made the answer wrong. Explain only that point again in different words, then ask again. |
| 9. Result | What they expected, what is true, and links to each source line. |

The guess comes first because an answer given after an explanation can be an echo. The guess records what the person believed. Check 2 avoids echoes too: Yaani says "₹500 each time" but never says ₹1,000, so the person has to apply the rule.

**Result headline**, calculated from the person's own answer:

- Guessed ₹80,000: "You expected ₹3,600 more than you'll get. Now you know before signing."
- Guessed right: "You read this one correctly. This loan costs you ₹18,244 in total."
- Any other number: state the difference, higher or lower.
- No number: show the total cost only.

"Agree", "I need to think" and "Talk to a person" have equal visual weight. Yaani never advises taking or refusing a loan.

### When things go wrong

| Situation | Behaviour |
|---|---|
| Microphone denied or missing | Switch to typing, with one line of explanation |
| Silence or unclear audio | Ask again. Not counted as wrong. |
| "Yes, I understood" | Ask for their own words. Not counted as wrong. |
| "I don't know" | Thank them and explain again. A second time on the same point ends in `needs_help`. |
| Wrong twice on one point | Show the answer and its line, offer human help, end in `needs_help` |
| Asks a question instead, even on the guess | Answer from the document with its line, or say it isn't there. Then ask the same question again. Not counted. |
| "Say that again" | Repeat the question |
| Sarvam unavailable | Say so. Prepared audio and typing continue. Check 1 becomes "How much will be short?" so that code alone can grade it. |

A `needs_help` result keeps the button locked and shows how to reach a person. It is never a dead end.

## 3. Sample data

Every company is fictional and labelled so on screen.

### Loan: Udaan Sample Finance

| Fact | Value | Source |
|---|---|---|
| Loan amount | ₹80,000 | Stated |
| Processing fee, deducted first | ₹3,600 | Stated |
| **Amount reaching the bank** | **₹76,400** | Stated |
| Interest | 22% a year, reducing balance | Stated |
| Term | 18 monthly instalments | Stated |
| Monthly instalment | ₹5,258 | Stated |
| **Total repaid** | **₹94,644** | Stated (18 × 5,258) |
| **Total cost** | **₹18,244** | Computed (repaid − received) |
| Yearly cost including the fee | about 28.3% | Computed (monthly internal rate of return × 12) |
| Missed instalment charge | ₹500 each time | Stated |
| Early closure charge | 4% of the principal still owed | Stated |
| Cooling-off period | 5 days | Stated |

A unit test must recalculate the instalment, total, cost and yearly cost.

```
1. Loan amount. The sanctioned loan amount is Rs. 80,000.
2. Processing fee. A processing fee of Rs. 3,600, which is not refundable, will be deducted from the sanctioned amount before payment. The borrower will receive Rs. 76,400 in their bank account.
3. Interest. Interest is charged at 22% per annum on a reducing balance basis.
4. Repayment. The loan is repayable in 18 equated monthly instalments of Rs. 5,258 each, a total of Rs. 94,644.
5. Late payment. Rs. 500 is payable for every instalment not received by its due date.
6. Early closure. A borrower who repays the loan in full before the end of the term must pay a charge of 4% of the outstanding principal.
7. Cooling-off. The borrower may cancel within 5 days of receiving the money by returning the principal with interest for the days used. No other charge applies.
```

### Gym: Dumroo Sample Fitness

| Fact | Value |
|---|---|
| Joining fee | ₹1,000 |
| Monthly fee | ₹1,500 |
| Minimum term | 12 months |
| **First-year total** | **₹19,000** |
| Leaving early | 50% of the remaining months' fees |
| Leaving after 3 months | 9 × 1,500 × 50% = **₹6,750** |

```
1. Fees. A joining fee of Rs. 1,000 is payable once at enrolment. The membership fee is Rs. 1,500 per month.
2. Minimum term. The membership runs for a minimum of 12 months.
3. Leaving early. A member who cancels before the minimum term ends must pay 50% of the membership fees for the remaining months.
4. Renewal. The membership renews for a further 12 months unless cancelled at least 30 days before it expires.
```

- Guess: "It's ₹1,500 a month. How much will you have paid by the end of the first year?" Truth: ₹19,000.
- Check: "Suppose you stop after 3 months and cancel. Do you pay anything more?" Truth: yes. A bare "yes" gets one follow-up: "How much, or how is it worked out?" Accept ₹6,750 or "half of the remaining months".

### Scripts

The Hindi is a draft. **A fluent speaker must read it aloud and correct it before use.**

| Key | English | Hindi (draft) |
|---|---|---|
| `loan.guess` | This loan is for ₹80,000. How much do you think will reach your bank account? | ये लोन 80,000 रुपये का है। आपके हिसाब से बैंक खाते में कितने पैसे आएँगे? |
| `loan.reveal_wrong` | The loan is for ₹80,000. But a ₹3,600 fee is cut first. So ₹76,400 reaches you. | लोन 80,000 रुपये का है। लेकिन 3,600 रुपये की फ़ीस पहले ही कट जाएगी। इसलिए आपके खाते में 76,400 रुपये आएँगे। |
| `loan.reveal_right` | That's right, ₹76,400. The ₹3,600 fee is cut first. | बिल्कुल सही, 76,400 रुपये। 3,600 रुपये की फ़ीस पहले कट जाती है। |
| `loan.total` | You'll pay ₹5,258 every month for 18 months. That's ₹94,644 in total. | आपको 18 महीने तक हर महीने 5,258 रुपये देने होंगे। कुल मिलाकर 94,644 रुपये। |
| `loan.late` | Each time you miss a payment date, ₹500 is added. | हर बार किस्त की तारीख़ चूकने पर 500 रुपये और लगेंगे। |
| `loan.close` | If you close the loan early, you pay ₹4 on every ₹100 you still owe. | लोन जल्दी बंद करने पर, बाकी मूलधन के हर 100 रुपये पर 4 रुपये देने होंगे। |
| `loan.check1` | Say you need the full ₹80,000 for a course fee. Will the money from this loan cover it? | मान लीजिए कोर्स की पूरी फ़ीस 80,000 रुपये है। क्या इस लोन के पैसों से पूरी फ़ीस भर जाएगी? |
| `loan.check2` | Suppose you miss two instalments. How much extra will you pay in charges? | मान लीजिए आप दो किस्तें समय पर नहीं दे पाए। चार्ज के कितने पैसे और लगेंगे? |
| `ack_only` | Great. Tell me in your own words so we're both sure. | अच्छा। अब अपने शब्दों में बताइए, ताकि पक्का हो जाए। |
| `dont_know` | That's fine. Let me explain it another way. | कोई बात नहीं। मैं दूसरे तरीक़े से समझाती हूँ। |
| `unclear` | I couldn't hear that clearly. Try again, or type it. | ठीक से सुनाई नहीं दिया। फिर से बोलिए, या लिख दीजिए। |

### Marathi scripts (P1)

The loan and gym checks both work in Marathi. The lines below are the main ones, and the rest are in `packages/core/src/fixtures`. They are drafts. **A native speaker must read them aloud and correct them before use.** The voice is `mr-IN`. Typed answers are graded as typed.

| Key | Marathi (draft) |
|---|---|
| `loan.guess` | हे कर्ज 80,000 रुपयांचं आहे. तुमच्या मते बँक खात्यात किती पैसे येतील? |
| `loan.reveal_wrong` | कर्ज 80,000 रुपयांचं आहे. पण 3,600 रुपये फी आधीच कापली जाते. म्हणून तुमच्या खात्यात 76,400 रुपये येतील. |
| `loan.reveal_right` | अगदी बरोबर, 76,400 रुपये. 3,600 रुपये फी आधी कापली जाते. |
| `loan.total` | तुम्हाला 18 महिने दर महिन्याला 5,258 रुपये भरावे लागतील. एकूण 94,644 रुपये. |
| `loan.late` | प्रत्येक वेळी हप्त्याची तारीख चुकली की 500 रुपये जास्त लागतील. |
| `loan.close` | कर्ज लवकर बंद केलं, तर उरलेल्या मुद्दलाच्या दर 100 रुपयांवर 4 रुपये द्यावे लागतील. |
| `loan.check1` | समजा कोर्सची पूर्ण फी 80,000 रुपये आहे. या कर्जाच्या पैशांत पूर्ण फी भरता येईल का? |
| `loan.check2` | समजा तुमचे दोन हप्ते वेळेवर भरले गेले नाहीत. जास्तीचे किती रुपये चार्ज लागतील? |
| `ack_only` | छान. आता तुमच्या शब्दांत सांगा, म्हणजे खात्री होईल. |
| `dont_know` | काही हरकत नाही. मी वेगळ्या पद्धतीने समजावते. |
| `unclear` | नीट ऐकू आलं नाही. पुन्हा बोला, किंवा टाइप करा. |

**Marathi amounts to read:** `७६४००`, `76 हजार 400`, `शहात्तर हजार चारशे`, `दीड लाख`, `अडीच हजार`, `साडेपाच हजार`. Marathi number words differ from Hindi, so they have their own table and test answers. Marathi words in an answer are then turned into the words the grader already knows (`grade/marathi.ts`), and a word it doesn't know never passes. The release bar of zero wrong answers passed applies to Marathi on its own.

## 4. Grading

Pure functions in `packages/core`, with tests, built before any interface.

1. **Transcribe** with Saaras and show the person: "I heard: ...".
2. **Hear it twice.** The same audio also goes through `translate` mode, at the same time. The person's own words decide. The English can stop a pass when its amounts differ or it says the opposite, but clumsy English never costs a right answer. Typed answers are graded as typed: machine translation turned "3,600 will be short" into "3,600 will be a little less".
3. **Read amounts in code** from both texts.
4. **Grade amounts in code.**
5. **Grade meaning with Prism**, on the English text, only where meaning matters.
6. **Combine** the evidence:

**An answer passes only when code understands all of it.** Everything else ends in `unclear`, or in a rule below that is not a pass.

1. **Read.** A spoken Hindi answer gives two texts, the original and the English. Typed answers and spoken English give one. An answer over 1,000 characters is not read. Rupee amounts count. Months, instalments, days, percent and other counts never count as rupees.
2. **Understand.** Code cuts each text into short statements. A statement is a known core, such as "3,600 short", "76,400 will come" or "500 each", plus any of the harmless extras known for that core, in any order: "still", "from my own pocket", "for two missed instalments". Fillers such as "I think" are skipped, but never a guess: "I guess 1,000" and "maybe 1,000" are asked again. One word outside these lists makes the statement *unknown*. A word for a person ("sir", "brother") is skipped only where it cannot be the subject: "sir, 1,000" but not "brother pays 1,000".
3. **Check roles.** Each amount must be said in its true role. "76,400 will come" is true. "The fee is 76,400" and "3,600 will come" are not. Other true amounts may stand beside the answer: "I need 80,000 but 76,400 will come", "500 each, so 1,000". ₹80,000 may be named as the loan or denied, and the course fee as the need: ₹80,000 on the first try, ₹78,000 on the retry. "The course fee is 3,600" is therefore not understood. The gym's "full fee" or "fee for nine months" is the fee for those months, never the charge for leaving, and "the full amount is 6,750" could be either, so it is `unclear`. ₹80,000 said to be arriving, it conflicts: alone it is `wrong`, beside a true amount the answer is `unclear`.
   Two amounts in one statement are read only when the words fix which one is the whole and which is the part: "3,600 cut from 80,000", "76,400 out of 80,000", "3,600 less than 80,000". Money is cut from, or arrives out of, the loan. It is short of the need. Swapped amounts are not understood.
   A deduction can also name the principal, fee and deposit together. In "80,000 loan minus 3,600 fee leaves 76,400 in hand", all three figures must match the document exactly, and code checks the subtraction. A separate shortfall must match the current course cost less the deposit, including on retry.
   If the borrower recaps earlier loan figures while answering a late-charge question, every amount must exactly match its stated role in the same loan. Code also checks that the loan less the fee equals the deposit. The earlier figures can never answer the late-charge question. The borrower must still identify the extra charge and give its exact total.
   For a late charge, “1,000. In total 1,000” restates one exact conclusion. “1,000, 1,000” alone may be two charges, so ask again. An exact answer followed by its calculation, such as “1,000. 500 times two”, must agree with the rate and count in the question. The same check applies to “कुल 1000 रुपये। पांच सौ दो बार।” The charge per instalment alone cannot establish the total.
4. **Check working.** Sums may be shown if they use this document's figures, code gets the same result, and the answer follows from it: "500 + 500 = 1,000", "9 months left, 13,500, half is 6,750".

An answer is **understood** when, in every text, no statement is unknown, every role and sum is true, and exactly one conclusion is left. A wrong amount given as an answer beside a right one ("1,600 short but 3,600 short") leaves two. So does a correction between amounts ("500, no, 1,000"): code does not choose between them. A "no", "not really" or "I don't think so" after the answer takes it back, with or without a full stop: "3,600 short, not at all". Only a full true statement may follow, such as "3,600 short, it won't cover the fee". Rules 3, 7, 12 and 13 pass only understood answers. On a situation step Prism can stop a pass: a yes/no that differs from the expected one does. It can never make one by itself, or rescue an unknown word.

A person can give a bare amount in digits or number words, with or without "rupees". When Yaani cannot interpret a reply containing an amount, it asks for the amount alone (`just_amount`). On the course question it repeats the current course price and asks how much will be short. Only the exact shortfall clears that question. The amount credited to the bank prompts another clarification. With no amount in the answer, Yaani repeats the question or its current follow-up.

**"No" at the start:**

- Straight before an amount ("No 3,600 short") it answers the question. Speech-to-text often drops the pause. This holds only for one "no" that opens the answer. "No, no 3,600 short" and "no shortage of 3,600" are unknown.
- Straight before a fee or money word, or an amount that is cut, needed or added ("No fee is cut", "no less money will come", "No 3,600 is cut", "No 3,600 more is needed") it denies the reason. The statement is unknown, whatever Prism says.

An answer that opens with "is", "will be" or "would be" is a question, so it does not pass.

**A spoken amount that looks wrong is read back first:** "I heard ₹5,000. Is that what you said?" Only "yes" counts it. "No" asks again and is not a miss. A "yes" here never passes anything.

**The wrong words are struck out.** When an answer is wrong, code finds the amount that made it wrong in the person's own words, in digits or in words, and the page strikes it out. If no amount was wrong, it strikes out the "yes" or "no" that opens the answer, or the whole answer when there is none. Nothing is struck out in an answer that is only unclear, and an amount that may be right never is. The wrong amount is used for that one reply and isn't saved.

The guess step is recorded, never graded or counted. Before any rule runs, Prism labels below the threshold are thrown away.

**Rules, applied in this order. The first match wins.**

| # | Evidence | Verdict |
|---|---|---|
| 1 | Nothing said, nothing readable, a number that could not be read, or too long | `unclear` |
| 2 | Two texts whose amounts differ, or an amount in only one of them. Amounts that the question itself says are left out when another amount is present | `unclear` |
| 3 | Several amounts, and the answer is not understood | `unclear` |
| 4 | "I understood" or similar, with no amount, even with "yes" in front | `ack_only` |
| 5 | "I don't know" or similar, with no amount | `dont_know` |
| 6 | A question, with no amount | `question` |
| 7 | **Amount step:** understood, and within 2% of the truth | `correct` |
| 8 | **Amount step:** understood, but an amount the step lists as a near miss (₹76,400 for "how much short?") | `unclear` |
| 9 | **Amount step:** understood, any other amount | `wrong` |
| 10 | **Situation step:** wrong yes/no with a matching amount | `unclear` |
| 11 | **Situation step:** understood with a conflicting amount, or a wrong yes/no with no amount. The yes/no must stand alone or be in an understood answer: "Yes, there will be a shortage" and "Yes, less money will come" are `unclear` | `wrong` |
| 12 | **Situation step:** understood, right yes/no or none, with a matching amount | `correct` |
| 13 | **Situation step, first version only** (and the gym's first follow-up): understood, right yes/no or none, no amount that answers differently, code finds the reason in the words **and** Prism matches it | `correct` |
| 14 | **Situation step:** right yes/no, or a reason code found, with no matching amount | `follow_up` |
| 15 | Anything else, including any amount in an answer that is not understood | `unclear` |
| 16 | **Both loan questions, in English, Hindi or Hinglish:** rule 3, 10 or 15 says `unclear`, but the words and Prism agree on what each amount is, as described below | `correct` |

The reasons code looks for in rule 13:

- **Loan 1:** a fee is cut first, or less than the full amount arrives. Interest or the instalment is not the reason.
- **Gym:** half, or 50%, of the fees for the *remaining* months. "50% of the joining fee" and "half of one month" are not.

**Rule 16, for Hinglish.** “Nahi bhai, only 76400 milega toh 3600 kam pad jayenge” is right, and code can't follow it as statements. It passes only when two checks agree, and neither can pass it alone:

1. **The words.** Code knows every word from a fixed list, every amount is in the contract, and the words beside each amount fit its role there. At least one amount must answer the question by those words alone. A “yes” in front, “tak” (up to), “wapas” (back), another person, a condition or an unknown word stops it, and Prism isn't asked. One amount by itself also needs “it falls short” in its own words, or for the late charge the number of instalments and that it is to be paid.
2. **Prism.** In one request it says what the person calls each amount (`choice`), and how likely each doubt is (`noul`): a guess, hearsay, a question, “it covers it”, “I get it back”. It is never told what is true. Every amount's true roles must reach 0.6, the answer 0.5, and every doubt must stay below its limit in `packages/core/src/grade/meant.ts`.

In speech, the English of the same recording can still stop it, as in rule 2. If Prism fails, Yaani asks for the amount alone. Marathi and the eight newer languages don't use this rule yet.

On a retry, only the retry's own amount matches. A reason, or ₹76,400 on loan check 1, gives `follow_up`, because Yaani has just said those aloud.

```ts
type Verdict = "follow_up" | "correct" | "wrong" | "unclear" | "ack_only" | "dont_know" | "question";
```

- An amount matches within 2%, unless the question sets a smaller gap in rupees. It never accepts ₹500 for ₹1,000.
- Loan check 1 sets a gap of ₹500 for the ₹76,400 that arrives, because 2% of a large number would hide a wrong shortfall. "About 76 thousand" matches. ₹75,000 and ₹77,900 do not: they are conflicting amounts. In a live course check, a rounded match alone prompts a follow-up for the exact shortfall. Only an exact accepted amount clears that follow-up. The prompt costs no wrong attempt.
- For check 1, a bare "yes" means "it will cover the fee". That is `wrong`, not `ack_only`.
- Check 1 accepts "no" with ₹3,600 short or ₹76,400 arriving. After a bare "no", ask "How much will be short?" That follow-up is an amount step with the truth ₹3,600. ₹76,400 there is `unclear`: ask again for the missing part.

**A retry never asks for a number Yaani has just said.** Each check has a second version with its own answer:

| Check | First version | Retry version |
|---|---|---|
| Loan 1 | Needs ₹80,000: short by ₹3,600 | Needs ₹78,000: short by ₹1,600 |
| Loan 2 | Two missed instalments: ₹1,000 | Three missed instalments: ₹1,500 |
| Gym | Leaves after 3 months: ₹6,750 | Leaves after 6 months: ₹4,500 |

The re-explanation gives the rule and the first version's answer, never the retry's.

**Counting, for each point:**

- `wrong` and `dont_know` share one counter, including on follow-ups. The second ends the session as `needs_help`.
- `unclear` and `ack_only` share another. After three, offer typing and human help. After six, end as `needs_help`.
- `question` counts for nothing.

**When Prism is unavailable**, situation steps become amount steps with the same truth: "How much will be short?" and "How much would you pay to leave after 3 months?"

- The Prism threshold starts at 0.85. Tune it on the test set. Compare the probability, not the `confidence` field.

**Amounts to read:** `76400`, `76,400`, `₹76,400`, `Rs. 76,400`, `७६४००`, `1,50,000`, `76.4k`, `seventy-six thousand four hundred`, `1.5 lakh`, `76 हज़ार 400`, `छिहत्तर हज़ार चार सौ`, `chhihattar hazaar`, `डेढ़ लाख`, `ढाई हज़ार`, `साढ़े पाँच हज़ार`. Hindi numbers from 1 to 99 are irregular, so use a full table with common spellings.

**Known mistakes get their own reply:**

| Answer | Reply |
|---|---|
| ₹80,000 for "how much reaches you" | "₹80,000 is the loan amount. ₹3,600 is cut first, so ₹76,400 reaches you." |
| ₹500 for "two missed instalments" | "That's the charge for one. Two missed instalments cost ₹1,000 extra." |
| ₹10,516 for "two missed instalments" | "Those are the two instalments, which you still owe. The extra charge is ₹1,000." |

**Test set:** at least 60 labelled answers across Hindi, English and mixed speech. Include answers that hold the right number with the wrong meaning. Cover right, wrong, vague, "yes I understood", "I don't know", questions, several numbers and nonsense.

**Release bar: zero wrong answers passed.** Publish the real results, including failures: [EVIDENCE.md](EVIDENCE.md), written by `npm run evidence`.

### Eight more languages

On the sample loan a person can also answer in Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil or Telugu. The grading above understands English, Hindi and Marathi, so these answers are put into English first, in `apps/yaani/lib/in-english.ts`.

1. **Code reads what it can.** An amount alone, the plainest sentences such as "৩,৬০০ টাকা কম পড়বে", "75 হাজার" as 75,000, and the words for "a thousand" and "five hundred". No model is asked.
2. **Sarvam 105B puts any other answer into English.** It is told the person's words and amounts, and never the terms or the right answer. If it leaves out an amount, it gets one more try.
3. **Code checks the English.** Every amount must be one the person gave in digits, none may be missing, and it must have as many "no"s as the answer. An amount in words, such as "three thousand six hundred", is refused, because only code may read an amount.
4. **Prism checks that both say the same.** Below 0.8, the English is thrown away.
5. **The English is graded** like any typed English answer. For a spoken one, the English that Saaras heard can still stop a pass.

If any step fails, Yaani asks for the amount alone (`just_amount`) and shows a number pad. That never counts as a wrong answer. An answer in English letters, such as "3600 taka kom porbe", is read only when it is an amount alone.

## 5. Architecture

```
Sample loan site (origin B)      Sample gym site (origin C)
        |     one script tag           |
        v                              v
      Yaani widget (iframe from origin A)
                    |
                    v
      Yaani server (origin A) ---> Sarvam APIs
                    |
                    v
              Netlify Blobs

After a pass: iframe -> token -> page form -> site's own server
              -> POST /api/v1/siteverify -> accept or reject
```

| Path | Purpose |
|---|---|
| `apps/yaani` | Landing page, widget iframe, API |
| `apps/yaani/app/demo` | Fictional loan and gym pages, each with its own server check |
| `apps/extension` | P1: Chrome extension. Added when P0 is done. |
| `packages/core` | Money parsing, grading, quote matching |
| `packages/loader` | `v1.js`, the script other sites include. Added with the widget. |
| `fixtures` | Terms, facts, scripts, prepared audio |

### Decision: Next.js and TypeScript, not FastAPI

One Next.js app serves the landing page, the widget and the API.

- The widget and `v1.js` must be JavaScript. FastAPI would add a second language, not replace the first.
- Speech, voice and language models all run on Sarvam's servers. We make HTTPS calls and run no models, so Python's machine-learning libraries give us nothing here.
- One set of types covers the API, the widget and grading.
- One deployment serves the page and API from the same origin, so the widget needs no cross-origin API setup.

Reconsider FastAPI if we start running our own models, need heavy document processing, or the people building this are much faster in Python. `packages/core` has no framework code, but it would have to be ported.

### Hosting

| App | Address |
|---|---|
| `apps/yaani` | `https://yaani.angarkar.tech`, on Netlify |
| Sample loan and gym | `https://yaani.angarkar.tech/demo/loan` and `/demo/gym`, in the same app |

- `angarkar.tech` is served by GitHub Pages, which only serves static files and cannot forward `/yaani` to an app on another host. `angarkar.tech/yaani` will be a static page that redirects to the subdomain.
- A subdomain also gives Yaani its own origin. Microphone permission and browser storage are then not shared with the other projects on `angarkar.tech`.
- The samples are pages in the same app, so there is one thing to deploy. They still use the public `v1.js`, and their servers check the token at the public address with a secret, as any other website would.
- Earlier copies of the samples stay at `udaan-sample-finance.netlify.app` and `dumroo-sample-fitness.netlify.app`. They show the widget working on an unrelated domain. They are not deployed again, so if a sample's terms change, their token check will refuse until they are removed or redeployed.
- If Netlify has trouble with our Next.js version, use Vercel. The addresses and code stay the same.

### Embed

```html
<script src="https://YAANI_HOST/v1.js" async defer></script>
<form action="/apply" method="POST">
  <div class="yaani" data-sitekey="demo_loan" data-doc="udaan-loan-v1"></div>
  <button type="submit">Agree</button>
</form>
```

`v1.js` adds the iframe with `allow="microphone; autoplay"` and puts the token in a hidden field named `yaani-response`.

- Each sitekey has a list of allowed origins. The iframe response sets `Content-Security-Policy: frame-ancestors` from that list.
- Both sides check the origin of every `postMessage`. Never send a token to `"*"`.
- Microphones need HTTPS. A host site's own policy can still block the microphone, so typing must always work.
- Choose the recording format with `MediaRecorder.isTypeSupported`. Stop recording at 25 seconds.

### The pen

A small sheet of paper, the contract itself, explains the terms on the page. `embed/paper.js` is its body and `embed/pen.js` decides where it goes. It is our own drawing and code, with no 3D library.

- **It follows the voice.** Each script lists the words it points at (`pointers` in `packages/core/src/fixtures`). `scripts/cues.mjs` finds when each amount is spoken in the recording and stores it in `audio/cues.json`, along with the loudness that moves the mouth. Nothing extra runs on the live site.
- **It is one sheet.** One white page with one curled corner. The body is a small 3D mesh (`foldPaper`). It stands, turns, bows, twists and jumps as one sheet (`bearing`), and explains with both hands (`gesture`).
- **It flies as a plane and marks as a marker.** It folds into a paper plane to reach the words, then rolls itself into a marker, whose tip follows each stroke exactly. When the marking is done it unrolls and rocks down like falling paper (`planeAt`, `rollPaper`, `land`). Long lines take longer than short ones, within a limit, so the voice never waits (`timesOf`).
- **One mark each** (`wayOf`). A sentence is highlighted with a yellow tip. An amount is underlined or circled with an ink tip. A line the person understood is ticked. It never highlights and underlines the same words.
- **It shows its working.** It writes a short note with an arrow in the person's language. Tests check that the words are in the terms, that every sum adds up, and that a retry's answer is never written early.
- **After a wrong answer** it says "Look at this line carefully", goes back to the words and marks them again. After a right one it ticks the line.
- **Two places.** When the terms are on screen, `v1.js` draws it on the website's page. Otherwise, as on most phones, it marks the quoted lines inside the widget. The website needs only `data-yaani-terms`, plus `data-yaani-scroll` if the terms scroll in their own box.
- **It can be interrupted.** A tap on the character, or Enter on it in the widget, stops the voice so the person can ask something. See "Questions from the person".
- **It stays out of the way.** The note never covers the line being explained. Clicks pass through everything except the character itself, and it never changes the page's HTML. The person can pause it, mute it or hide it. With reduced motion on, it moves without animation. If it cannot load, the plain highlight still works.

### Told and written

A person says or types what they were told about a deal, in their own words, and gives the paper as text, a photo or a PDF. Yaani shows each promise beside the paper's own line. In the same box they can ask what they want to know, such as "how many years do I pay, and what do I get?" Nobody else is recorded, and Yaani never says that anyone lied.

0. Spoken words are tidied by Dictate, which leaves out the "um"s, repeats and false starts. If a number in the tidy text is not in what was heard, or Dictate is down, the person gets the words as they were heard. Either way they read the text and can change it before anything is compared.
1. The model splits what they said into up to six promises, each with their exact words and one English sentence. Code drops any whose words they did not say, and Prism drops any whose English means something else. Prism marks down rough words that are right ("50000 something everyear till 8 year"), so a promise about money paid or received stays without it when every number in the English is one they said, and neither text has a word such as "not" or another period such as "every month".
2. For each promise, the model points at up to two sentences of the paper. Code drops any that are not in the paper.
   "I found nothing about this" has no line to check it against. So for those promises only, a different model, Gemma 4 on Token Factory, reads the paper again. What it finds goes through the same checks. The page says that the paper was read twice only when both readings finished. If the second model is down, the first answer stands.
3. Prism compares the two. `different` means the line would be an unpleasant surprise to someone who believed the promise. `same` needs the line to confirm it, almost no surprise, and every number of the promise to be in the line. Anything else is `missing`: the paper does not settle it. Surprise is tested first, so a costly exit is never called the same as "leave any time".
4. An explanation passes the same checks as a summary, and may not add "up to" or "at least" to an exact figure. If none passes, the person sees the line alone.
5. The model also lists up to three questions, each in the person's exact words. Prism drops anything that asks nothing. A question is never shown as a promise. Each one is answered from the paper as in `/summary/ask`, with its lines.
6. Where a policy's schedule gives the yearly premium, the number of years and what comes back, code reads those rows, does the sum and writes the answer. No model touches it. The page shows what is paid in all, what comes back and the difference. Where more comes back than goes in, it also shows the yearly growth, because a big amount after many years can be slow growth. If a row is missing, unclear or disagrees with another, there is no sum. Bonuses and tax are not counted in it, and the page says so. What the family gets on a death comes from its own row in the same way.
   The same rows settle what the person was told about them. "You only pay for 8 years" is `different` when their own row says 12, and code adds up what the extra years cost. A policy often has lines for customers with another premium paying term. Those are taken out before any model reads the paper, so none can make a wrong promise look right.
   Code also works out time. From the policy term, the payout period and the line that says when in the year the money is paid, it finds when the first money comes, the last payment and the end. "Payable at the end of the policy year" after twelve years of payments means thirteen years after the start, not twelve. If the paper does not say when in the year, the answer gives only the year. Dates need the day that the policy started: the paper's own if it has one, or else the day the person says or picks. That day is sent with their questions and not kept. A day read or said wrongly is easy to see, because the month is always written in words.
   In the same way code answers how much is paid and received after any number of years or until today, the amount for each month, when all the money is back, its yearly growth, and what leaving early gives back, from the paper's own table or sentence. For growth, it finds the rate at which the payments and the money that comes back are worth the same. A bonus is counted as paid at the end, and the answer says so. Where the paper leaves a doubt, there is no figure. Prism only picks which of these a question is about (one `choice` call), and code corrects it where the words settle the matter.
   Asking to cash out can mean a scheduled payout or closing the policy early. If the words or the scores leave both possibilities open, Yaani asks which one the person means. They can tap, type or speak either answer. The scheduled payout keeps the start date they supplied. Early exit needs its own clause. An example for one year alone cannot establish the earliest date.
   These sums hold only if every payment is made, and the answer says so. For somebody who says they have stopped, code counts the yearly payments they made and holds that against the paper's own rule. Too few: it says that nothing comes back. Enough: it works out the smaller amount, but only by a ratio that the paper gives. If the count isn't clear, Yaani asks for it. It reads the time limit and cost of starting again from the paper too, and always says to get the company's answer in writing.
   Every reply is said aloud, including "I couldn't find this in the terms". If somebody asks about a loan and the paper is a policy that never mentions one, code says so and offers two questions about the policy.
   A bonus is shown apart from the fixed money, never mixed with it. Papers usually give the rule ("a percentage of the Sum Assured on Maturity") and not the rate, because the company sets that every year. Code reads the rule, the amount it applies to and the number of years. The rate comes from the paper, or else from what the person was told, says or types. Yaani never supplies one. Code then gives the bonus, the total, how much of it is fixed and the yearly growth with it, and says so if the paper does not guarantee the rate. A compound bonus, a missing row or two different rates give no amount.
   A loan works the same way when `extractLoan` finds the instalment, the number of months and the loan or the amount that reaches the bank. Code gives the monthly amount, the total, what is cut first, what the loan costs and its yearly rate on the money received (`loanCost`), and what is paid and left after any number of instalments, on a day or until today. Dates are counted from the first instalment: the paper's own if it gives a full one that agrees with its last, or else the day the person says or picks. "I took the loan on 5 July" is not taken for that day, because the first instalment often comes later. Questions about paying late or early, the quoted interest rate or a single fee are answered from the paper's lines. If the paper says the rate can change, the sums say so.
7. `/compare/whole` explains the rest, for somebody who may not know what to ask: what the paper is, what they pay, paying late, leaving early and, for insurance, what the family gets. Where the paper does not say, the page says that and tells them to ask the company. Other lines that could cost money follow. No line is explained twice. Prism has let through two misreadings in which every number was right, so code refuses them here, in summaries and in answers: days "after the grace period" that the line does not give, and money that "you" get for your own death.
8. The character explains all of it aloud by itself, and the page follows the voice. A person can stop it at any word, ask something by voice or by typing, and let it carry on from there. An answer can be closed, and the page always keeps room for the bar, so it covers nothing that is being read. After Stop it stays quiet until they press Listen.
9. Where there is a sum, the character asks for the total the person will pay. Code checks the number. "I understood" is not an answer, and a wrong or unclear total is explained and asked again. Somebody may give a time instead, such as "till 2031" or "12 years". Code then checks that against the paper and the start date, says whether it is right, and asks for the total again without giving it away. This is for the person only: it unlocks nothing and is not kept.

The person can send the explanation to themself or to somebody at home, or print it.

The page is `/compare`. Photos are made smaller in the browser, which also drops hidden details such as location. Several pages are read one at a time and joined in order, and the text stays editable. At the end the person can copy a message, in their language, asking the seller to put the unsettled promises in writing.

### What a loan really costs

`/loan` takes the loan amount, what reached the bank, the monthly instalment and the number of instalments, plus the rate they were told and the fees in the Key Facts Statement (KFS) if they have them. The calculator uses no model. `loanCost` in `packages/core` does the sums and code writes every sentence.

A person can type the figures, paste loan terms or upload photos or PDFs via `/api/v1/paper`. The paper and result screens in `/compare` can open the calculator with a copy of the paper in memory. Going back restores the comparison. The handoff uses neither the URL nor browser storage.

- `extractLoan` reads labelled lines in the browser. It leaves conflicting or missing figures blank and never fills the quoted rate or KFS fee total. Document users must check the figures, including the actual bank credit, before calculating. Editing the paper resets the figures and confirmation. Only matching source lines appear beside the figures and in the report.
- Optional practice uses the person's own numbers and typed answers. It creates no token or receipt and never blocks the letter.
- A person may download a text report with the figures, supporting lines, costs, letter and an optional follow-up status and date. Follow-up details stay in memory until they leave or change the figures. No reminders are sent.

- The yearly rate is the monthly rate at which the instalments are worth exactly what reached the person, times twelve. Every charge is counted, as in the APR that RBI's KFS rule asks lenders to show.
- The instalment is compared with the one that the told rate gives on what is still owed. It is called a flat rate only when it matches interest on the full loan for the whole time.
- A fee counts as unlisted only if the person says what the KFS shows. The rule quoted is [RBI/2024-25/18](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12663), for loans approved from 1 October 2024. The next step follows the [Ombudsman Scheme, 2026](https://www.rbi.org.in/scripts/FS_FAQs.aspx?Id=153): the lender first, then RBI after 30 days, within 90 more.
- The letter asks for a refund only when there is an unlisted fee. Otherwise it asks for the statement and the breakdown. Yaani does not send it and never says that a charge is illegal.

### API

| Route | Purpose |
|---|---|
| `POST /api/v1/sessions` | Start: `{sitekey, docId, lang, parent}` |
| `POST /api/v1/sessions/:id/answers` | Send `{turn, text}`, `{turn, action}` or a form with `turn` and `audio`. Returns the next screen. |
| `POST /api/v1/sessions/:id/ask` | The person's own question: `{question}` or a form with `audio`, plus `earlier`, up to four past questions and the lines that answered them. Uses no turn and counts for nothing. |
| `POST /api/v1/sessions/:id/agree` | A passed session gets a token |
| `POST /api/v1/sessions/:id/receipt` | The address of a finished session's receipt |
| `GET /api/v1/audio/:clip?s=session` | Play a prepared clip, or the part of it that a `Range` header asks for. Never accepts free text. |
| `POST /api/v1/reminder/prepare` | Accepts only `{lang}`. Checks the primary account with a fixed [language detection](https://docs.sarvam.ai/api-reference/text/identify-language) request. Only HTTP 402 triggers the same check on a distinct backup. A successful check returns a single-use ticket valid for 90 seconds. |
| `POST /api/v1/reminder` | With permission, upload `audio`, `lang`, `consent` and `ticket` as a form. The ticket selects one account for both generation and verification. Neither clip may be retried or redirected. |
| `POST /api/v1/siteverify` | Server to server: `{secret, response}` |
| `GET /r/:receiptId` | Receipt with an unguessable ID |
| `POST /api/v1/summary` | Up to five points from a page or selected text. Limited by size, by visitor and by a daily cap. Nothing is stored. |
| `POST /api/v1/summary/ask` | A question about a page: `{text, question, lang, earlier, explaining}`. `explaining` holds the lines that were being read aloud when the person interrupted, so that "why?" makes sense. Only lines that are in `text` count. |
| `POST /api/v1/paper` | Reads a photo (JPEG or PNG), a scan or a PDF up to 4 MB, sent as the body, and returns `{text}`. A PDF with its own text is read without Sarvam. The file is not kept. |
| `POST /api/v1/compare` | What a person was told or asks, beside what the paper says: `{told, paper, lang}`. Returns `points`, `answers` and, for a policy with a clear schedule, `sums`. See "Told and written". |
| `POST /api/v1/compare/whole` | What anybody should know before they agree to a paper, and the other lines that could cost money: `{paper, lang}` |
| `POST /api/v1/compare/told` | Turns the person's own voice into text for them to check: a form with `audio` and `lang`. The recording is not kept. |
| `POST /api/v1/summary/translate` | `{lang, lines}`: up to five of those points in Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil, Telugu, Assamese, Maithili or Urdu. Takes only English lines this server signed, so it cannot be used to translate anything else. |
| `POST /api/v1/loan` | What a loan costs, with signed sentences: `{borrowed, received, instalment, months, told, listed, lang}`. Nothing is kept. |
| `POST /api/v1/summary/speech` | Speaks one of those points. Refuses any line this server did not sign. |

```json
{
  "success": true,
  "outcome": "understood",
  "doc_id": "udaan-loan-v1",
  "doc_hash": "sha256:...",
  "language": "hi-IN",
  "checks_passed": 2,
  "completed_at": "2026-12-27T10:15:00Z",
  "error_codes": []
}
```

- Session IDs are unguessable. Every answer names its `turn`, and one write per turn is saved with compare-and-set, so parallel answers cannot buy extra tries.
- Sessions, tokens, receipts and limits live in Netlify Blobs with strong consistency. Its conditional writes (`onlyIfMatch`, `onlyIfNew`) give the compare-and-set, so no database is needed. Local work and tests use memory.
- True values stay on the server until their step. The browser bundle never contains them, and `/audio/:key` serves only clips the session has reached.
- `v1.js` passes the host page's origin when it creates the iframe. The server checks it against the sitekey, limits `frame-ancestors` to that site's list, and the iframe posts messages only there. No valid parent, no token.
- The token is created on the server from a passed session, when the person chooses Agree in the widget. A passed session can create a new one for 30 minutes, replacing the last.
- Sites compare `doc_id` and `doc_hash` with the terms they are showing. A wrong secret never uses up a token.
- Tokens are random, stored only as a hash, valid for 5 minutes and usable once. One conditional write consumes them, so two requests cannot both succeed.
- Each token is tied to its sitekey and document hash.
- `needs_help` returns `success: false`.
- The sample site's server rejects a missing, fake, reused or expired token. The locked button alone is only decoration.

## 6. Sarvam products

Checked against [docs.sarvam.ai](https://docs.sarvam.ai/llms.txt) on 22 December 2026. Saaras, Bulbul, Prism and Translate have been called live. We call the REST API directly, so there is no SDK to load.

| Product | Job | Notes |
|---|---|---|
| [Saaras](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras) `saaras:v4` | Hears answers | Up to 30 seconds per request. `transcribe` and `codemix` write digits; `verbatim` and `translit` write words. |
| [Bulbul](https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul) `bulbul:v4-flash` | Speaks | Set the model, because the default is v3. 2,500 characters per request. 11 languages. |
| [Prism](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) `sarvam-prism` | Judges meaning, and whether an answer put into English still says the same | Do not send `temperature`, `max_tokens` or `stream`; they return 422. |
| Translate `mayura:v1`, `sarvam-translate:v1` | Summaries of any page, in eight languages and in three more | 1,000 characters per request. Not used for grading. |
| Sarvam 105B `sarvam-105b` | Finds terms on a page, and puts answers in eight languages into English | Validate its output in code |
| Document AI | P2: reads PDFs | Runs as a background job |
| [Dictate](https://docs.sarvam.ai/api-reference/dictate/clip) `POST /v2/dictate` | Tidies what a person says they were told | 30 seconds and 10 MB per clip. Never used for grading, because it drops the first half of a correction. |
| [Token Factory](https://docs.sarvam.ai/api/token-factory) `gemma4` | Reads the paper again before Yaani says that it found nothing | Answers without thinking first. Not tuned for Indian languages, so it gets the English claims, and Prism checks what it finds. |
| [Managed Agents](https://docs.sarvam.ai/managed-agents/overview), the agents behind Cowork | Writes answers that try to fool a question | A host of its own, `chat.sarvamclaw.sarvam.ai`. One session for each question, deleted afterwards. Up to a minute. |
| Content Studio dubbing `POST /dubbing/jobs` | Dubbed the homepage guide | Run once, by `scripts/dub-guide.mjs`. The Marathi dub changed an amount, so only the Hindi one is used. |

[Errors](https://docs.sarvam.ai/api/getting-started/errors-troubleshooting): a wrong key returns 403, and empty credits return 402. Retry only 429, 500, 502 and 503, with increasing waits. Do not retry a 429 whose code is `seat_budget_exhausted_error`.

Prepare every fixed line as audio in advance. Limit public sessions by IP address and set a daily spending cap. At the cap, continue with typed amounts and say that voice is paused.

## 7. Any page: summary and check (P1)

Start only when both sample sites work. One engine serves the browser extension and a script tag, `/summary.js`, that any website can add. There is nothing to paste: it reads the page, or the text the person selected.

### Finding the terms

1. Get the page text. Cap its length, and tell the person if only part was read.
2. Ask Sarvam 105B (`sarvam-105b-conversations`, which answers in about a second) for up to five terms that affect money or the freedom to leave, each with an exact quote and one plain English sentence.
3. Code drops any item whose quote is not in the text.
4. Code drops any item with a number that is not in its quote, or that is a different kind of number, such as ₹2 for 2%.
5. Ask Prism whether the line supports both the heading and the explanation. If it does not, 105B explains the line once more without seeing the rest of the page, because the first try often borrows from the next sentence. Drop the item if that fails too.
6. Translate the heading and explanation into Hindi and Marathi. Each field must keep the same figures, including repeated amounts. Code recognises local digits. Prism checks the meaning of both fields together. If a numeric point fails these checks, the reader can try the checked English heading and sentence with Sarvam Translate in formal mode. Limit this to one point per language within the summary budget. Both attempts face the same checks. Keep the original available if the second attempt also fails.
   Eleven more languages are made only when a person picks one, so nobody pays for a language that is not read. For Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu, the reader tries Sarvam Translate first when the title or sentence contains a digit. It tries Mayura first for other lines. If the result fails validation and the daily budget allows, the other model gets one attempt at that line. It applies the same script, number and meaning checks to both. Both failures leave the original available. Sarvam Translate does Assamese, Maithili and Urdu, which can be read but not heard, because Bulbul has no voice for them; the panel says so. Sarvam supports neither Bhojpuri nor Haryanvi, so they are not offered. Our amount reader does not know number words in these languages, so code compares digits instead: a line with a number missing, added or changed is not shown, and neither is one whose amount is partly in words, such as "5 lakh". Prism checks the meaning (`lib/summary-more.ts`). If Sarvam fails, the panel says so and offers to try again. Questions to Yaani work only in English, Hindi and Marathi so far, and the panel says that too.
7. Show the points as "Read automatically. Check the highlighted line."
8. If no point is left, say that no clear money terms were found. That does not mean there are none.

### Two options

| Mode | Behaviour | Result |
|---|---|---|
| `summary` | Speak and highlight each point | None. It never creates a token, a pass or a receipt that says "understood". |
| `check` | The same, then a situation from a template with two possible terms | The person sees which term applies and its source. No token, because no website asked for one. |

`check` needs at least two points. With fewer, offer the summary only.

The shared panel offers one situation when two checked lines in the selected language cover distinct, supported topics. Code chooses the scenario from the source and English explanation. The person can tap the relevant term or type 1 or 2, including Devanagari digits. Acknowledgements and ambiguous choices prompt another try. A wrong choice shows the relevant line and offers a different situation. The answer stays in the panel. Opening practice pauses questions and preserves the current draft and history.

On phones and desktops, `/read` accepts pasted terms. The page sends the text to the same panel after an explicit action. Editing returns to the original text, clearing discards it, and neither action puts it in a URL or browser storage.

### Questions from the person

A question goes in the same box as an answer. The grader tells them apart (`readAsking` on the guess, rule 6 on a check), the widget looks up the answer, says it, and asks its own question again. A question with a rupee amount in it is treated as an answer, because "is it 80,000?" is one. Steps that ask nothing, and the summary panel, have an "Ask a question" box. Tapping the character opens it too. `apps/yaani/lib/ask.ts` answers only from the document in front of the person.

1. Sarvam 105B writes the question out in full, so "why?" becomes "why is the processing fee deducted?". It returns up to three exact sentences, including any that change the answer, and a short plain answer. A long page is searched in parts, and the best match wins.
2. Code drops sentences that are not in the document. With none left, Yaani says the terms do not say, and to ask the company. It never answers from general knowledge.
3. Prism checks that the sentences answer the question and support the explanation. Code checks that every number in the answer is in those sentences. If a check fails, 105B writes one more explanation from the line alone, which has to pass the same checks. If that fails too, only the line is shown.
4. Hindi and Marathi are translated and checked as in the summary.

- **While a guess or check question is open, it explains everything except what that question is about.** There it shows the line only, or a person could ask Yaani for the answer. A line that holds the answer to the guess is held back until the guess is made.
- **It can be interrupted.** A tap stops the voice mid-sentence. After a spoken answer, the same recording goes on from the last pause before the tap (`lib/resume.ts`). If the answer was not spoken, or the person is typing again, a "Carry on" button does it. While a guess or check question is open, a tap opens the answer box instead, because that box takes questions too.
- **It remembers the last four questions**, in the open tab only. The browser sends them with the next question, along with the lines that answered them, and the server stores nothing. Code drops any line that is not in the document. Starting again forgets them.
- **It never makes up a reason.** Prism judges whether the person asked why, and whether the lines say why. If they do not, code adds "I couldn't find a reason for this in the terms, so ask the company why."
- **It answers first and stops.** If an answer fails its checks, its first sentence is tried alone before a new one is written. A time the person asked about ("after 10 days?") may be repeated in the answer. An amount may not.
- **It never turns a payment into a refund.** Prism reads "by returning the principal" as money coming back to the person. So code rejects an English explanation that promises money back when its lines do not (`promisesMoneyBack`), and Yaani explains the lines again or shows them alone.
- A tap on the website's page never opens the microphone until the person has used it in the widget, because that tap reaches us through the website's own page.
- A question counts as no attempt and can never pass anything.
- It gives the rule and never works out a sum. Only code does arithmetic.
- If Sarvam is down, the samples still show the line that code knows. Other documents say it is not working.

### Extension

- Chrome, Manifest V3, in `apps/extension`. The interface is a side panel.
- Permissions: `activeTab`, `scripting`, `sidePanel`, `contextMenus` and `storage`. It does not ask for access to all sites, and has no background reading.
- Clicking the icon grants [`activeTab`](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) access until the page is left. Handle that click and open the panel with `sidePanel.open()`. After moving to another page, the person clicks again.
- It sends the page text to Yaani's server. The Sarvam key is never in the extension.
- It highlights the quote on the page itself. If the page has changed, it shows the quote in the panel.
- It escapes page text before showing it, and treats it as data, never as instructions.
- Test the microphone in the side panel early. If Chrome blocks the permission prompt there, ask for it on a separate extension page. Typing always works.
- [The developer guide](DEVELOPERS.md#use-it-on-any-other-site) explains how to load it from the repo. Chrome Web Store [review](https://developer.chrome.com/docs/webstore/review-process) usually takes a few days and can take weeks, so do not depend on a listing.

Test ten varied real pages on 28 December. If more than two give a wrong or misleading point, leave it out of the submission.

## 8. Developer portal

`/portal` lets any business put the check on its own terms. The engine runs a *document* (`CheckDoc`): the terms, their facts, scripts and steps. The two samples are documents that ship with Yaani. The portal builds the rest with `buildDoc` in `packages/core/src/build.ts`.

1. **Add the terms.** A PDF, a text file or pasted text. `tidyTerms` mends lines that a PDF broke. A scanned PDF has no text, so the portal asks for it to be pasted.
2. **Pick clauses.** Sarvam 105B suggests up to five. It only names a kind of clause and points at numbered lines. Code reads the figures from those lines and drops any suggestion that does not hold. The business can press any line with an amount and add its own.
3. **Approve.** The business sees each explanation, question and right answer in every language, and approves them one at a time. An approval is tied to the exact wording, so any change needs a new one.
4. **Publish.** It gets a site key, and a secret that is shown once. A published document never changes. Publishing again makes a new one, and visitors keep the old one until then.

| Kind | Example | First question | Retry |
|---|---|---|---|
| `each_time` | ₹500 for every missed payment | Two times | Three times |
| `repeats` | ₹1,500 a month, ₹1,000 once | 3 months | 5 months |
| `leave_early` | 50% of the fees for the remaining months | Leaving after a quarter of the term | After half |
| `cut_first` | ₹3,600 cut from ₹80,000 | What reaches you | How much short, if you need a little less |
| `percent` | 2.5% card surcharge | On ₹10,000 | On ₹25,000 |

**No model writes a question or an amount.** People wrote the sentences, code fills in the figures and works out both answers. The Hindi and Marathi are drafts like the others.

**Grading uses the samples' rules with the business's own figures.** "700 for two missed payments", "40% of 10,800 is 4,320" and "after 2,500 is cut I get 47,500" pass only where every figure in them is true. "48,000 will be charged" does not pass a question about what reaches the person.

**Try to trick it.** A Sarvam agent writes 12 answers to one question: 4 right, 4 mistaken, and 4 that sound sure and prove nothing. It is told what is true, and nothing about how answers are graded. Yaani then grades them as it grades a customer, and the business sees every answer with what happened to it. `scripts/examine.mjs` lets the same agent loose on the samples and saves each round in `tests/examined.json`. Each answer is then read, labelled by what it says and not by what the agent meant, and added to the test set. The agent has a daily cap of its own (`YAANI_DAILY_EXAMS`).

**Said aloud.** `scripts/say-answers.mjs` says saved answers with computer voices, hears them with Saaras and grades them as the live site grades a spoken answer. `tests/spoken.json` keeps what was heard, so later code is tried on the same words for free.

**How customers did.** For each published question, the business sees how many people answered at the first try, after another try, or needed a person. Yaani keeps only the numbers. They change once in 5 finished checks, so the business can't tell how one customer did. Only finished checks count. `apps/yaani/lib/results.ts`

**A clause is refused** when a figure is not in the terms, its sentence appears twice, the answer is not a whole number above ₹12 (smaller numbers are heard as counts), or another likely amount equals the answer. The business is **warned** when the sentence has a limit, tax or condition, or does not say what the clause claims, such as "every day" for a charge on every payment.

- There is no guess step yet, because what a person expects depends on the offer and not only on its terms.
- Sign-in is a portal key, shown once. The server keeps its hash and an `HttpOnly`, `SameSite=Strict` cookie. A lost key cannot be recovered.
- Only the listed websites, and Yaani's own `/try` page, can show a check. The widget's address names the page it is on, `frame-ancestors` lets only that page frame it, and the server refuses a page that the site key does not list.
- New lines are spoken by Bulbul when first needed and then kept. The pen's timing for them is estimated from the text, not measured.
- Portal checks and suggestions share a daily cap of their own (`YAANI_DAILY_PORTAL_CALLS`), so they cannot use up the samples' calls.

Not built: email sign-in, teams, clauses without an amount, and proof that a business owns the website or name it enters.

## 9. Privacy and safety

- Say that audio goes to Sarvam before recording starts. Do not store audio on our server.
- Do not store what a person said or typed. It is shown back once. Counts of finished checks hold numbers only. A receipt holds the result only, and the person can delete it.
- Read a page only after the person clicks. Delete page and pasted text within 24 hours.
- Do not collect names, phone numbers, addresses or ID numbers.
- Treat document text and answers as data. Neither can change grading rules, truth values or the outcome.
- Say "evidence of understanding". Never call it legal proof or say it makes a company compliant.
- No timers, shaming or celebration for agreeing.

## 10. Interface

- Phone first, at 360 px wide. Body text 18 px or larger, main amount 48 px or larger.
- One clear action per screen. The microphone shows Listening, Checking or Speaking.
- Always show captions and the text of what was heard.
- Highlight the line in the original document, not a rewritten one.
- Works with a keyboard and a screen reader. Respects reduced motion.
- Looks closer to a clear printed receipt than an AI chat app.

| Moment | Target |
|---|---|
| Widget ready | under 2 seconds |
| Prepared audio starts after a tap | under 0.5 seconds |
| Reply after the person stops speaking | under 3 seconds |

## 11. Delivery in small PRs

| Day | PRs |
|---|---|
| 25 Dec | Fixtures and loan maths test · amount reading · grading table · Sarvam client · one page that grades a spoken amount |
| 26 Dec | Sessions API · guess and reveal · explain with highlights · checks and retries · typing and error states |
| 27 Dec | Tokens and siteverify · `v1.js` and iframe · loan site check · gym site check |
| 28 Dec | Fixes from user testing · receipt · then, if P0 is done: term finder · paste box · extension |
| 29 Dec | Bug fixes · README with real results · submission |

## 12. Open questions

1. **Is code from before 25 December allowed, and is reusing existing code allowed?** The event page says "Start building" on 25 December and gives no rule on either. Ask the organisers.
2. **Which Saaras mode gives the cleanest amounts?** Test on 25 December.

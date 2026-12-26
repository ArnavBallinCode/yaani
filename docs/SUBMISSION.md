# Yaani · Save More Money

[Watch the loan film (1:22)](https://yaani.angarkar.tech/#film) · [Try the fictional loan](https://yaani.angarkar.tech/demo/loan) · [Source code](https://github.com/ArnavBallinCode/yaani)

## Pitch

You need ₹80,000 for a course. The lender approves ₹80,000. Will that cover the bill?

In Yaani’s fictional example, a ₹3,600 processing fee leaves ₹76,400. Yaani asks what you expect before showing the deduction, points to the exact line and explains it aloud in English, Hindi or Marathi. Then it asks you to apply the rule. Saying “I understood” never unlocks the agreement.

A borrower can also [compare a sales promise with the document](https://yaani.angarkar.tech/compare), [check the cost of a loan](https://yaani.angarkar.tech/loan) or [paste terms](https://yaani.angarkar.tech/read). The calculator asks the borrower to confirm the actual bank credit. The downloadable report separates quoted figures from personal entries and includes a letter the borrower can edit and send themselves.

## How Sarvam fits

- Saaras transcribes questions and spoken answers. Bulbul reads explanations aloud.
- Sarvam 105B Conversations suggests terms and answers questions. Prism checks support against the quoted lines. Code verifies figures, calculates costs and controls grading.
- Document AI reads photos and scans. Text PDFs use their existing text when possible.
- An embedded check gives the host a single-use token for server verification. Standalone practice never issues a token.

## Reproduce the demonstration

Use only fictional data. Paste the following into the loan calculator.

```text
Loan amount: ₹80,000
Net disbursed amount: ₹76,400
EMI: ₹5,258
Term: 18 months
```

1. Inspect each highlighted line. Enter 22 for the quoted annual rate and leave the optional fee total blank.
2. Confirm the fictional bank credit and calculate. The 18 repayments total ₹94,644. Subtracting ₹76,400 gives a cost of ₹18,244.
3. Switch to Hindi and press Listen. Try the practice question, then download the report. No complaint is sent.
4. To test a separate website’s agreement gate, open the fictional loan above. Try “I understood” before answering in your own words.

## Evidence and limits

The demo records a local production build. Work began before the event opened on 25 December. Commit history records the development timeline.

On 25 December the production build passed typechecking and 1,128 automated tests. A live Sarvam test read four figures from a fictional scan. Synthetic speech made a round trip through Bulbul and Saaras in all three languages, with the amount parser recovering the three test figures. The comparison test identified a cancellation promise that conflicted with its source.

A first run on ten public pages returned 39 points. Of those, 38 quotes matched literally. The matcher normalises whitespace. A separate repeat using whitespace normalisation matched all 32 quotes returned across eight successful pages. Other requests encountered provider rate limits. This checks source matching only. Human evaluation of the explanations is outstanding.

The loan journey passed at 360 pixels wide in Chrome and WebKit. The unpacked extension panel was tested with simulated responses. Real phone microphones, real speakers and fluent review of the Hindi and Marathi copy remain outstanding. Yaani provides evidence of understanding and does not certify legal compliance.

# Yaani · Save More Money

**Would an ₹80,000 loan cover an ₹80,000 course?** [Open the full fictional agreement](https://yaani.angarkar.tech/demo/agreement). No account, upload or microphone is required.

1. Tick **I’ve read and understood this agreement**. Signing stays locked. Select **Check my understanding** and choose a language.
2. Guess the deposit. Follow the highlight to [Section B](https://yaani.angarkar.tech/demo/agreement#schedule). The ₹3,600 processing fee leaves ₹76,400 in the account.
3. At the course question, try “Yes, I understood”. Then explain the shortfall using the amounts on screen. Apply the late fee to the next question. Even after both checks pass, you can leave without signing.

[Watch the full agreement and two real questions (1:30)](https://yaani.angarkar.tech/film/agreement) · [Hear the six synthetic replies (0:42)](https://yaani.angarkar.tech/film/voices) · [Try the compact loan form](https://yaani.angarkar.tech/demo/loan) · [Source code](https://github.com/ArnavBallinCode/yaani)

At [0:36](https://yaani.angarkar.tech/yaani-agreement.mp4#t=36.44) the acknowledgement stays locked. The loan uses scripted typing and selected Bulbul audio. At [0:56](https://yaani.angarkar.tech/yaani-agreement.mp4#t=56) a Hindi speaker asks about a policy. The clarification was recorded separately on fictional terms. A different borrower asks about getting papers back at [1:13](https://yaani.angarkar.tech/yaani-agreement.mp4#t=72.68).

## What the check establishes

The host can verify a one-use confirmation for the tested terms. Passing two scenarios does not establish that someone understood every clause. The [browser extension](https://yaani.angarkar.tech/extension) offers personal practice. Only a site that integrates the check can require it before signing.

[Watch two people ask four loan questions (0:43)](https://yaani.angarkar.tech/film/community). At 0:32, listen for how Yaani handles a missing date for returning the original papers. [See three comments beside the changes they prompted](https://yaani.angarkar.tech/film/community#changes). The [four reviewers](COMMUNITY.md) gave qualitative feedback on the demo. Their comments are separate from the voluntary study.

[See the short cut (0:58)](https://yaani.angarkar.tech/film/short) or [open the screenshots](https://yaani.angarkar.tech/film#screens). The main film has English, Hindi and Marathi captions. The [two 15-second clips](https://yaani.angarkar.tech/film/embed#clips) show the upfront fee and the retry.

[Plain-text guide](https://yaani.angarkar.tech/llms.txt) · [Machine-readable results and limitations](https://yaani.angarkar.tech/evidence.json) · [Verification script](../scripts/check-discovery.py)

## Try it in one sitting

1. [Start the walkthrough](https://yaani.angarkar.tech/demo) in English, Hindi or Marathi. Try “Yes, I understood”, then choose ₹80,000. Read the fee line and apply it to the next loan.
2. Listen to the original deduction. Pick the smaller EMI and check the full repayment figures. Ask the scripted agent about the fee, then download the two offers with their source lines.
3. [Practise negotiating](https://yaani.angarkar.tech/offers?sample=1) after confirming the fictional figures. Choose either offer, request a waiver and compare a written revision. Nobody contacts a lender automatically.
4. [Judge two replies yourself](https://yaani.angarkar.tech/listen). Listen for the difference between guessing a number and using it confidently. On the third pair, see which correct answer Yaani missed.
5. [Challenge the grader](https://yaani.angarkar.tech/benchmarks) with a guess, then a definite answer. Inspect the saved examples and the failures on fresh ones.

[Three money lessons](https://yaani.angarkar.tech/learn) include the verified Hindi dub. The [voluntary study](https://yaani.angarkar.tech/impact) measures paired answers on fictional examples. We have no paired study results or verified savings to report. See the [study protocol](STUDY.md) and [phone checks](PHONE-QA.md).

[Watch the real widget in a fictional lender’s form (1:03)](https://yaani.angarkar.tech/film/embed). Skip to “Still locked” to see what happens after “Yes, I understood”. The local recording uses typed replies and selected Bulbul prompts. The last chapter shows server verification.

## Can the reader handle a different agreement?

On 28 December 2026 we ran [five short fictional checks](../scripts/check-agreements.mjs) against the public question endpoint. The four answers below included the expected figure and a matching source excerpt. All returned excerpts were literal substrings of the input. For the missing fee, the service returned `not_found` with no answer or citations.

| Question | Expected evidence | Distractor |
| --- | --- | --- |
| When must the rental deposit be returned? | 21 days | Deposit and rent amounts |
| How far ahead must I cancel renewal? | 7 days | A 14-day trial |
| What is the illness waiting period? | 90 days | A 365-day policy |
| What is deducted for processing? | ₹2,300 | ₹45,000 principal |
| How much does cancellation cost? | No amount stated | ₹799 monthly price |

Run `node scripts/check-agreements.mjs` to test the evaluator offline. Add `--live` to send the five English text questions to Yaani once, using provider credits. The script reports outcomes only. It stops on a service failure.

This is a small developer smoke test. It checks the presence of the target figure and citation, not the meaning of every word. It does not test OCR, human understanding or general accuracy on unseen contracts.

## What we changed after watching someone use it

In [a recorded session (0:59)](https://yaani.angarkar.tech/film/field), a first-time user asked questions in Hindi without coaching. After hearing scheduled payment dates he asked when he could cash out, paraphrased here in English. The clip ends as the reply starts. The team had permission to record and share the session.

[Compare the recorded screen with the separate replay](https://yaani.angarkar.tech/film/field#screens). [Try both choices on a fictional policy](https://yaani.angarkar.tech/benchmarks#field). Yaani now checks the original wording, asks which event the person means and keeps the start year for scheduled payments. An example for one year alone cannot establish the earliest exit date. The example uses the same schedule code as the reader and contains no personal material. We have not observed the participant repeat this task.

The team reports 17 people tried their own documents. Feedback was generally positive and people expressed interest in using Yaani. One developer also tested adding the widget to a loan website for a non-banking financial company. We have no independently verified completion rate or production rollout. We do not add the developer or recorded participant to the 17.

## Pitch

You need ₹80,000 for a course. The lender approves ₹80,000. Will that cover the bill?

In Yaani’s fictional example, a ₹3,600 processing fee leaves ₹76,400. Yaani asks what you expect before showing the deduction, points to the exact line and explains it aloud in 11 languages. Then it asks you to apply the rule. Saying “I understood” never unlocks the agreement.

A borrower can also [compare a sales promise with the document](https://yaani.angarkar.tech/compare), [check the cost of a loan](https://yaani.angarkar.tech/loan) or [paste terms](https://yaani.angarkar.tech/read). The calculator asks the borrower to confirm the actual bank credit. The downloadable report separates quoted figures from personal entries and includes a letter the borrower can edit and send themselves.

## How Sarvam fits

[Follow the decision](https://yaani.angarkar.tech/sarvam) on one fictional loan. Switch between two recorded replies that both mention the right bank deposit. Only the clear reply passed the saved fee check. Select **Check this recording live** to see what Saaras hears now. The page flags a changed decision and stops before agreement. The scripts, audio hashes and outcomes are [checked against the saved tests](../apps/yaani/test/sarvam-walkthrough.test.ts).

[Check the dubbing](https://yaani.angarkar.tech/sarvam#more) by playing the second example and switching languages. We rejected a dub that changed the amount. The same page connects each Sarvam tool to a task, a demo or review, and the code behind it.

[Hear a clause from a real scan of fictional terms](https://yaani.angarkar.tech/benchmarks#languages). The original stays in view while you change the explanation. This example has 13 written explanations and 10 recordings. The Tamil version kept the 4% figure but called the charge interest. We withheld it and added a check for that error. [See what we checked](READER-CHECK.md#checking-one-clause-across-languages).

- Saaras transcribes questions and spoken answers. Bulbul reads explanations aloud.
- Sarvam 105B Conversations suggests terms and answers questions. Prism checks support against the quoted lines. Code verifies figures, calculates costs and controls grading.
- In eight more languages, Sarvam 105B puts a borrower's answer into English. Code checks that no amount or “not” was lost and Prism that the meaning is the same, before our code grades it. [What opened the button, and what didn't](EVIDENCE.md#eight-more-languages).
- Dictate tidies a spoken account of what the seller promised. Code keeps the raw words if a number changed.
- Gemma 4 on Token Factory reads the paper again before Yaani says that a promise is not in it. Its findings pass the same checks.
- Document AI reads photos and scans. [Try a fictional scan](https://yaani.angarkar.tech/read?sample=scan), then compare the extracted amounts with the original. Text PDFs use their existing text when possible. [Scan results and language gaps](READER-CHECK.md).
- For eight other languages, Sarvam Translate handles lines with digits first and Mayura handles the rest first. A rejected line gets one checked retry when the budget allows. Sarvam Translate also covers Assamese, Maithili and Urdu.
- A Cowork agent, run by our own code on Sarvam Managed Agents, makes up answers to trick a question. Yaani grades them, and we [publish what got through](EVIDENCE.md).
- Cowork also drafted 84 lines for four typed practice offers. We [checked them all and changed 18](../cowork/README.md), and code sets every figure.
- We used the [Content Studio dubbing API](../scripts/dub-guide.mjs) to turn the [English guide](https://yaani.angarkar.tech/guide-en.mp4) into a [40-second Hindi version](https://yaani.angarkar.tech/guide-hi.mp4). We replaced one unclear Hindi line with Bulbul. The Marathi dub said 56,400 instead of 46,400, so we [re-recorded that track](../dubbing/README.md).
- Voice Agents plays a pushy loan agent in a one-minute practice call. It worked in one real Hindi call, and opened on the public site on 26 December with five calls in all.
- When you practise, by voice or by typing, Prism says what each line asks, and code decides which hidden costs you found. On 540 new lines written by Sarvam models, it [heard 311 of 327 such questions](EVIDENCE.md#the-practice-call), up from 243 with word lists alone.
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

### Why check the numbers in code?

We compared [1,654 saved replies in 11 languages](EVIDENCE.md#what-if-a-chatbot-decided). Each standalone model got the terms, question, correct answer and grading instructions. Yaani’s column records the first time it saw each reply across development rounds.

| Which replies passed immediately? | Yaani | Sarvam 105B | Sarvam 105B Conversations |
| --- | ---: | ---: | ---: |
| Wrong or insufficient (1,078) | 1 | 34 | 159 |
| Correct (576) | 314 | 573 | 574 |

Yaani allowed fewer mistaken passes but asked for clarification on 262 correct replies. Those extra questions matter for a borrower trying to finish. The [saved decisions](../tests/chatbot.jsonl) concern individual AI-generated answers with AI-assisted labels. They cannot tell us how many people understood a whole agreement or how much money anyone saved.

### Other checks

The demo records a local production build. Work began before the event opened on 25 December. Commit history records the development timeline.

On 25 December the production build passed typechecking and 1,128 automated tests. A live Sarvam test read four figures from a fictional scan. Synthetic speech made a round trip through Bulbul and Saaras in all three languages, with the amount parser recovering the three test figures. The comparison test identified a cancellation promise that conflicted with its source.

A first run on ten public pages returned 39 points. Of those, 38 quotes matched literally. The matcher normalises whitespace. A separate repeat using whitespace normalisation matched all 32 quotes returned across eight successful pages. Other requests encountered provider rate limits. This checks source matching only. Human evaluation of the explanations is outstanding.

On [153 matching synthetic recordings](LOAN-AUDIO.md), Yaani accepted 55 of 62 correct replies after the wording changes, up from 14 on the same clips. Neither run accepted any of 91 wrong, uncertain or acknowledgement replies. A later deployed revision accepted 6 of 8 correct and 0 of 15 other replies on the remaining recordings. On a separate set of unfamiliar typed replies, it accepted 25 of 41 correct answers on the first run and 41 of 41 after we worked on the misses. All 35 wrong or uncertain answers stayed locked both times. These are AI-written regression cases. We still need uncoached speakers on real phones.

On [413 more AI-written typed replies](https://yaani.angarkar.tech/benchmarks#wording), immediate acceptance of positive labels rose from 106 to 179 of 250. All 163 other replies stayed locked. We replayed each of the 71 remaining positive labels twice. A scripted correct amount always advanced, and a wrong one never did. These are [regression tests with known limitations](LOAN-AUDIO.md#larger-wording-test).

The loan journey passed at 360 pixels wide in Chrome and WebKit. The unpacked extension panel was tested with simulated responses. Independent tests of the loan check with real phone microphones, speaker diversity and fluent review of Hindi and Marathi remain outstanding. Yaani provides evidence of understanding and does not certify legal compliance.

## Try the smaller EMI

1. Open [Compare offers](https://yaani.angarkar.tech/offers), choose the fictional example and check both sets of figures. Both offers deliver ₹76,400. B asks for ₹1,058 less each month but costs ₹6,156 more over the full term. The comparison assumes equal monthly payments with no separate charges.
2. Open the simulator under A. Type “What if I miss three payments?” and check the count. Select the cited ₹500 charge. Total cost changes from ₹18,244 to ₹19,744 with other terms fixed. Early settlement and extensions require an actual quote.
3. Request a waiver, edit the draft, then keep A and replace B with a revised offer. No message is sent. Only compare totals directly when the money received matches.
4. Try [document questions](https://yaani.angarkar.tech/lens) with redacted terms. Keyword matches are a starting point and can miss conditions. Ask a follow-up and check the original lines. The pay-later form calculates cash versus instalment cost from confirmed entries.
5. [Money records](https://yaani.angarkar.tech/savings) are optional. Potential differences are separate from user-reported refunds. Identical amounts in a category on the same day count once. Cancellation dates have no background notifications.

## Reproduce the comparison checks

With Chrome installed, run `YAANI_ALLOW_LOCALHOST=1 npm run build` from the repository root. From apps/yaani run `YAANI_ALLOW_LOCALHOST=1 node ../../node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000`. In another terminal at the root, install the test driver outside the checkout and run

```bash
driver=$(mktemp -d)
npm install --prefix "$driver" playwright-core@1.66.1
NODE_PATH="$driver/node_modules" node scripts/check-offers.cjs
```

This uses disposable Chrome contexts at 360 and 1280 pixels, including two generated text PDFs. No Sarvam calls are required for the scripted checks. Separate local checks exercised live transcription, quoted answers, a follow-up and speech playback with fictional terms. An injected prerecorded question tested microphone restart and stop in Chrome. Real phone acoustics remain untested.

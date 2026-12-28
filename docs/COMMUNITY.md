# What people asked Yaani

[Watch the 43-second film](https://yaani.angarkar.tech/film/community) · [English captions](../apps/yaani/public/yaani-community.en.vtt) · [Phone cut](https://yaani.angarkar.tech/yaani-community-phone.mp4) · [Try the full fictional loan](https://yaani.angarkar.tech/demo/agreement)

## Two people, four questions

The last question is worth hearing. A participant wants to know when the lender will hand back the original papers and issue a no-objection certificate (NOC). Yaani says it couldn’t find that information and suggests asking the company before agreeing.

| Jump to the recording | What the person asked about | What the recording shows |
| --- | --- | --- |
| [0:00](https://yaani.angarkar.tech/yaani-community.mp4#t=0) | Monthly instalments | Yaani describes how much to pay each month and how many payments to make. |
| [0:09](https://yaani.angarkar.tech/yaani-community.mp4#t=8.8) | Closing a different loan early | The second person hears which balance the fee applies to. |
| [0:20](https://yaani.angarkar.tech/yaani-community.mp4#t=20) | Missing an instalment | Yaani explains when the late charge applies and how often. |
| [0:32](https://yaani.angarkar.tech/yaani-community.mp4#t=31.7) | Getting the original papers back | Yaani leaves the date open. |

Both participants gave permission to share the recordings. We removed pauses, unrelated conversation and an incomplete exchange. The voices play at their original speed. Both cuts show the same interactions. The first person used a different loan example from the second.

These clips document the questions and spoken replies. They don’t establish the accuracy of the underlying agreements, typical response times, unassisted completion, comprehension gains or money saved.

## What the community noticed

The team shared screenshots from four reviewers on X and Discord. One person wrote on both platforms. Two screenshots captured the same Discord comment. Each person is represented once on the [homepage](https://yaani.angarkar.tech/#reviews).

- In his [public post on X](https://x.com/_darsshh_/status/2137550647243469186), Darsh Yadav picked out the initial guess, the highlighter and the explanation of the early repayment charge in rupees per hundred. [Open the original screenshot](../apps/yaani/public/community-post.png).
- One Discord reviewer tried a simple acknowledgement and made a mistake. “When I got a question wrong, it showed me the exact line in the terms, then asked again with a new amount.”
- Another highlighted follow-ups. “The interactivity is nice and it’s very easy to ask follow ups and clear doubts”
- A fourth liked being able to explain the fee aloud in their own language and seeing the amounts change on retry.

The [community discussion](https://discord.com/channels/1273898584864985098/1534487423289921598/1587105096355938304) may require membership. The homepage summarises the comments. The [review excerpts and responses](https://yaani.angarkar.tech/film/community#changes) omit private names and handles.

These comments concern the loan demo. They tell us nothing about how many people completed the [separate XY/YX exercise](STUDY.md). Its links only set the order. A score stays in the volunteer’s tab unless they choose to export and share it. We have no returned pairs to report as of 29 December. We do not add commenters to the earlier document tester count.

## What changed in the [embedded loan demo](https://yaani.angarkar.tech/demo/loan)

Two reviewers raised three issues. [See the revised screen](../apps/yaani/public/community-shortfall.png) from our scripted replay of the fictional loan. It shows the estimate prompt, the two amounts and the empty answer box. [PR #201](https://github.com/ArnavBallinCode/yaani/pull/201) contains the changes.

| Reported difficulty | Change | How to check it |
| --- | --- | --- |
| The amounts disappeared when the follow-up asked about a shortfall. | The course fee and deposit now sit directly above the answer controls. Both come from the current question. | Try the question on a narrow phone with the keyboard open. Check that both figures stay visible without revealing the answer. |
| A rough range in Hinglish led to repeated requests for an exact number. | A written hint acknowledges the estimate and explains why the check needs one amount. The spoken prompt still asks for the amount. | Try a range, then one exact amount. Verify that the range alone keeps Agree locked. |
| Starting over kept the previous typing mode. | Starting a fresh session restores the microphone button and clears the previous draft. Typing is still available. | Restart after typing. Check that both options are visible and recording starts only on request. |

The [widget test](../scripts/check-widget.cjs) exercises the embedded loan in English, Hindi and Marathi. In English it also restarts, checks that the microphone is idle, and verifies that a retry shows the new course fee. [Service tests](../apps/yaani/test/service.test.ts) cover typed ranges and simulated speech transcripts, including “maybe shayad 4–5 hazaar”. We checked the interface in Chrome and WebKit with phone-sized viewports. Physical keyboard behaviour and a repeat test with the original reviewers remain unverified.

## What changed in the [practice call](https://yaani.angarkar.tech/practice)

A fifth person tried the pushy loan agent and wrote to us on Discord. They liked the idea and said that it needed work.

| What they told us | Change | How to check it |
| --- | --- | --- |
| “your agent kept repeated the same pushy lines to which anyone will say no.” | Code picks a line that answers what was just said, and never uses the same push twice in a call. [PR #197](https://github.com/ArnavBallinCode/yaani/pull/197) | Say that you want to ask your family, then that you're busy, then no. |
| “User can ask a similar question in multiple ways might even break the question into multiple sub questions.” | Sarvam Prism reads each line and gives odds for each hidden cost. Code decides what counts, and joins small questions that add up to a big one. | Ask “so what will I actually see in my bank?” |
| “Need some intelligence to figure out what the user asked and how close all those questions were to your specific question.” | The result separates what was asked, what only came close, and what never came up. | Ask “what are you people keeping for yourself?” and finish. |
| “make the user exp more intuitive by getting rid of few things or managing them better.” | The page opens straight into the talk, with one list of offers and a count of what's been found. The voice call is a link below, and only when one is available. | Open the page on a phone. |

On 540 new lines written by Sarvam models, Yaani heard 311 of the 327 questions about a hidden cost, up from 243 with word lists alone. [How we tested it](EVIDENCE.md#the-practice-call). The reviewer hasn't tried it again yet.

## Other field evidence

The [Hindi policy recording](https://yaani.angarkar.tech/film/field) is a separate first-use session. The team also [reported 17 people trying their own documents and a developer testing an integration](SUBMISSION.md). We don’t add the recordings, social comments or developer to that total.

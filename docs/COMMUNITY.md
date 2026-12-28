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

In a [public post on X](https://x.com/_darsshh_/status/2137550647243469186), a builder described how guessing the deposit first made the deduction easier to remember. The moving highlighter tied the change to a specific clause. Expressing a percentage as rupees per hundred helped explain the cost of early repayment.

Other feedback described trying to get through with a simple “yes”, seeing the relevant line after a mistake, and getting a new amount on the retry. One person singled out how easy it was to ask follow-up questions.

These are paraphrases from X and Discord. The [community discussion](https://discord.com/channels/1273898584864985098/1534487423289921598/1587105096355938304) may require membership. One reviewer appeared on both platforms. We keep this feedback separate from the people in the film.

## What changed in the [embedded loan demo](https://yaani.angarkar.tech/demo/loan)

| Reported difficulty | Change | How to check it |
| --- | --- | --- |
| The amounts disappeared when the follow-up asked about a shortfall. | The course fee and deposit now sit directly above the answer controls. Both come from the current question. | Try the question on a narrow phone with the keyboard open. Check that both figures stay visible without revealing the answer. |
| A rough range in Hinglish led to repeated requests for an exact number. | A written hint acknowledges the estimate and explains why the check needs one amount. The spoken prompt still asks for the amount. | Try a range, then one exact amount. Verify that the range alone keeps Agree locked. |
| Starting over kept the previous typing mode. | Starting a fresh session restores the microphone button and clears the previous draft. Typing is still available. | Restart after typing. Check that both options are visible and recording starts only on request. |

The [widget test](../scripts/check-widget.cjs) exercises the embedded loan in English, Hindi and Marathi. In English it also restarts, checks that the microphone is idle, and verifies that a retry shows the new course fee. [Service tests](../apps/yaani/test/service.test.ts) cover typed ranges and simulated speech transcripts, including “maybe shayad 4–5 hazaar”. We checked the interface in Chrome and WebKit with phone-sized viewports. Physical keyboard behaviour and a repeat test with the original reviewers remain unverified.

## Other field evidence

The [Hindi policy recording](https://yaani.angarkar.tech/film/field) is a separate first-use session. The team also [reported 17 people trying their own documents and a developer testing an integration](SUBMISSION.md). We don’t add the recordings, social comments or developer to that total.

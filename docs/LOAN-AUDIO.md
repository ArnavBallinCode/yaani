# How Yaani handles unfamiliar loan answers

## What changed after the held-back test

In the [first run](#first-wording-revision), four good answers about paying the course fee and twelve about late charges prompted a repeat. The [same 76 replies](../tests/audio-audit/unseen.json) are now development cases. We kept the original results and listed the [16 decisions that must change](../tests/audio-audit/clarifications.json) separately.

| Typed sessions | Correct replies accepted | Other replies accepted |
|---|---|---|
| First time seeing these replies | 25/41 | 0/35 |
| After revising the rules | 41/41 | 0/35 |
| All three sets after revision, counted once | 142/146 | 0/177 |

The revised rules distinguish the full course price from the borrower's own contribution and an instalment from a penalty. A borrower who says ₹500 per missed payment and ₹990 for two now gets a clarification. Showing the calculation requires an exact total.

The [session test](../apps/yaani/test/loan-replay.test.ts) verifies every decision against the published counts. The other four intended-correct replies still need clarification. Three are phrased as questions and one uses an ambiguous multiplication shortcut. The typed replay uses no model labels. The speech results below belong to separate earlier runs.

### Extra checks on the same examples

- We reused 177 negative cases and added uncertainty, corrections or conditions to the 146 intended-correct replies in their original language. This made 2,670 more cases. All 2,847 stayed locked, even when a test double returned maximum scores for `no` and `reason_match` wherever the session asked for a model judgement. These transformations share wording and are not independent observations.
- The [arithmetic test](../packages/core/src/grade/per-miss.test.ts) builds nine fictional agreements with charges from ₹100 to ₹900. For each language and question, it varies the stated rate, count and total separately. All 54 consistent combinations passed. All 1,242 conflicting combinations stayed locked.
- Run `npm test -- apps/yaani/test/loan-replay.test.ts packages/core/src/grade/per-miss.test.ts` from the root. Neither test calls a provider. Neither measures how people speak or what they learn.

### Did the full loan work on the public site?

On 27 December 2026 IST, the [deployed build](https://github.com/ArnavBallinCode/yaani/actions/runs/52009211547) at [4d6ab92](https://github.com/ArnavBallinCode/yaani/commit/4d6ab92f77641326b9e0165908fa7b0b0ca574bb) accepted all [16 corrected wordings](../tests/audio-audit/clarifications.json) in 12 scripted sessions. We paired four fee replies with late-charge questions, supplied the exact fee for setup in the other sessions and used each of the 12 penalty replies once.

- Five uncertain replies named the right amount. Agree stayed locked until a clear answer arrived.
- Seven wrong first replies triggered the harder three-instalment question.
- All 12 sessions returned a receipt link. The fictional lender accepted all 12 single-use tokens, then rejected each second use.

This checks the public API and lender handoff using familiar typed examples in English, Hindi and Marathi. It measures neither speech nor how often people understand after a clarification. Each run requires the server to confirm `sampleTest: true` before sending answers. These sessions stay out of the homepage counts.

To repeat locally, start the [isolated loan server](PHONE-QA.md#embedded-loan-and-number-entry) and run `node scripts/check-loan-replies.mjs http://127.0.0.1:3000` from the root. The [runner](../scripts/check-loan-replies.mjs) prints only case IDs, languages and outcomes. Its optional `--live` mode uses real service quota on the public demo.

## Larger wording test

We kept [413 more typed replies](../tests/new-wording.jsonl) separate from the 323 above. An AI writer supplied the replies after the original rules were frozen. Two models labelled them blind. We kept a positive label when both called it right and a negative label when neither did. The first run preceded the changes. Later runs use familiar examples.

| Same 413 cases | Positive labels accepted immediately | Other replies accepted |
|---|---:|---:|
| [First run](https://github.com/ArnavBallinCode/yaani/commit/236b45d83f7e15fef42baa1fcbb90395a6712353) | 106/250 | 0/163 |
| English after revision | 71/86 | 0/53 |
| Hindi after revision | 57/81 | 0/58 |
| Marathi after revision | 51/83 | 0/52 |
| All three languages after revision | 179/250 | 0/163 |

Yaani now recognises more ways to explain a deduction, a per-instalment charge or a calculation. It checks the figures even when a speaker switches languages. It still asks again on questions, ambiguous wording and conflicting figures. For example, [line 304](../tests/new-wording.jsonl#L304) and [line 312](../tests/new-wording.jsonl#L312) give the right late charge but name ₹70,640 as the deposit. The [fictional terms](../packages/core/src/fixtures/public.ts#L7) say “The borrower will receive Rs. 76,400 in their bank account.” Both stayed locked. We kept both positive labels in the denominator.

**What happened next?** We replayed each of the 71 held positive labels twice. An exact amount supplied by the test advanced all 71. A wrong amount advanced none. Each of the 250 completed sessions produced a two-check receipt and a confirmation that worked once. The test supplied setup answers and the other check. These are scripted attempts, so they cannot tell us how many people would finish.

Run `npm test -- apps/yaani/test/loan-replay.test.ts -t "replay all 413"` from the repository root. The [test](../apps/yaani/test/loan-replay.test.ts) checks the file digest, starts a fresh in-memory sample session for each case, supplies favourable model scores offline and checks the published counts by language. No speech service or API key is required.

## First wording revision

We were asking people to repeat answers even when they had explained the deduction correctly. The [revised grader](https://github.com/ArnavBallinCode/yaani/commit/167c5d901a36005bb39ca619930e457e5a79cc85) checks which amount the speaker means. It now asks for an exact shortfall if a borrower rounds the deposit. It also rejects a correct fee paired with a conflicting deposit.

**Spoken replay.** We reran the first 153 of 176 original clean WAVs before the primary account ran out of credit. These files include English, Hindi and Marathi. We matched each by SHA-256 before comparing it. The rows below use the same answers in the same voices.

| Test on those 153 clips | Correct answers accepted | Other answers accepted |
|---|---|---|
| Original test | 14/62 | 0/91 |
| First revised grader | 55/62 | 0/91 |

The revised run used live Saaras and a local application session for each answer. One Prism request failed and the code handled that turn. All 55 successes produced a two-point receipt and a single-use token. Each token verified once and failed on reuse. All 98 holds refused agreement. We used scripted answers for the other steps. This replay ran during development, before the final exact-amount and conflicting-claim checks. It measures familiar wording. We have no repeat result for noisy speech or uncoached human speakers.

**Remaining 23 recordings.** Once the deployed app confirmed these automated sessions would stay out of the homepage totals, we replayed the remaining files through its public API. This batch used the [later deployment](https://github.com/ArnavBallinCode/yaani/commit/5988beb23ca852daa127005f1a94aac1ac0a07a6) with the stricter checks. The 15 wrong or unproven replies stayed locked. Six correct replies passed and two prompted clarification, both on the three-miss retry. For each success the fictional site accepted the token once and refused it on reuse.

| Test on the remaining 23 clips | Correct answers accepted | Other answers accepted |
|---|---|---|
| Original test | 0/8 | 0/15 |
| Deployed revision | 6/8 | 0/15 |

Together the two revised batches accepted 61/70 correct recordings and 0/106 others. The original run on those files accepted 14/70 and 0/106. These are two development revisions on **familiar synthetic answers**, not a single release benchmark. A fresh human study is still needed.

**Typed sessions.** Here is what happened through the application at the first wording revision. Each row uses AI-written replies. We used the first two groups to improve the rules. The last group remained unseen until testing. No speech recognition or Prism labels were used in these offline sessions.

| Input set | English | Hindi | Marathi | All correct accepted | Other answers accepted |
|---|---|---|---|---|---|
| [Original](../tests/audio-audit/inputs.json) | 21/23 | 21/23 | 24/24 | 66/70 | 0/106 |
| [Additional](../tests/audio-audit/additional.json) | 11/11 | 12/12 | 12/12 | 35/35 | 0/36 |
| [Unseen](../tests/audio-audit/unseen.json) | 8/13 | 7/13 | 10/15 | 25/41 | 0/35 |

- The [first raw parser diagnostic](../tests/audio-audit/first-diagnostic.json) on the additional cases accepted 17/35 intended-correct answers and 1/36 others. That one was a rounded ₹76,000 deposit for ₹76,400, within the old tolerance. In the session replay it triggers a question about the shortfall. The raw parser and the session check different things.
- The unseen set had 16 requests to clarify. Four concerned the deposit or funding the gap. Twelve involved late charges. Yaani often struggled to separate normal instalments from a penalty explained in the same sentence. It accepted 10/14 correct deposit answers, 9/14 two-miss answers and 6/13 three-miss answers.
- The two new writers supplied 72 and 81 candidates. We removed one and five exact matches respectively after the normalisation described below, also checking against prior sets. The writers supplied the intended labels. Independent human review is pending. The first unseen run and the replay after the conflicting-claim fixes gave identical decisions.
- The [session test](../apps/yaani/test/loan-replay.test.ts) starts with the guess and explanation, sets up the right check and scores one answer. It uses a deliberate wrong answer to reach the retry. It checks the lock before the answer and after each hold, and finishes each success through receipt, verification and refusal of token reuse.

[Spoken decisions and file hashes](../tests/audio-audit/voice-replay.json) · [Typed decisions](../tests/audio-audit/typed-replay.json). Run `npm test -- tests/audio-audit.test.ts apps/yaani/test/loan-replay.test.ts` to check the saved comparisons and replay all 323 typed sessions locally. This never contacts Sarvam.

## Original test before the changes

On 27 December 2026 we tested the [loan check at f6ff059](https://github.com/ArnavBallinCode/yaani/tree/f6ff059c280b5f1e4ebcd0d96269d19c659bcfca) in English, Hindi and Marathi. The grader stayed fixed throughout.

**The main problem was wording.** On clean synthetic speech Yaani accepted 14 of 70 intended-correct answers immediately. It asked again on 56 and marked none wrong. It accepted none of the 106 wrong, uncertain or acknowledgement replies. Of the 56 misses, 55 were also misses in typing.

These are single-question decisions on a fictional loan. People have yet to verify the labels, listen for mispronunciations and try the whole conversation on their own devices. There are no measured borrower outcomes, real-world error rates or savings here.

## First completed decisions

Each cell gives passes divided by trials. A pass means the answer cleared one check. A request to repeat or confirm an amount stayed locked. The two rightmost columns cover a preselected subset of the clean recordings.

| Language | Typed correct | Typed other | Clean correct | Clean other | Noisy correct | Noisy other |
|---|---|---|---|---|---|---|
| English | 6/23 | 0/35 | 5/23 | 0/35 | 4/12 | 0/18 |
| Hindi | 5/23 | 0/35 | 5/23 | 0/35 | 3/12 | 0/18 |
| Marathi | 4/24 | 0/36 | 4/24 | 0/36 | 2/12 | 0/18 |
| All | 15/70 | 0/106 | 14/70 | 0/106 | 9/36 | 0/54 |

All 90 paired recordings had the same pass decision in both conditions. On those exact 36 correct replies the clean result was also 9/36. Comparing 9/36 to 14/70 would mix different replies.

| Question | Typed correct | Clean correct | Noisy correct |
|---|---|---|---|
| Can the loan cover an ₹80,000 course after the fee? | 1/24 | 1/24 | 1/12 |
| Total charges for two missed payments | 8/23 | 8/23 | 4/12 |
| Total charges for three missed payments | 6/23 | 5/23 | 4/12 |

The [fictional terms and calculations](../packages/core/src/fixtures/server-loan.ts) give ₹76,400 after the ₹3,600 fee and ₹500 per missed instalment. The first question needs a conclusion and an explanation or valid amount. The other two ask for ₹1,000 and ₹1,500 respectively. Acknowledging the terms or guessing the right number is insufficient.

## Why so many repeats?

In an offline replay without Prism labels, every typed pass decision matched the live run. Of the 55 missed correct replies, 54 contained wording the parser did not recognise and one had an unreadable number. Yaani requested just the amount on 53. A matching figure alone would be dangerous. All 36 uncertain replies included an exact accepted figure.

The [earlier speech test](EVIDENCE.md) chose correct answers that already passed when typed. That isolated the added difficulty of speech. This test included every eligible reply before finding out whether typing would work. The two scores answer different questions.

### Separate follow-up experiment

After seeing the misses, we chose the first correct typed reply in file order that triggered a request for just the amount for each question and language. The [48 scripted continuations](../tests/audio-audit/amounts.json) replay those nine starting points, checking for that prompt each time. Each voice then gave the correct amount or a specific wrong amount. These were repeated figures spoken by eight voices.

| Spoken amount | English | Hindi | Marathi | Total |
|---|---|---|---|---|
| Right amount accepted | 9/9 | 9/9 | 6/6 | 24/24 |
| Wrong amount accepted | 0/9 | 0/9 | 0/6 | 0/24 |

Yaani asked for confirmation on all 24 wrong amounts. The test stopped there. Nobody was asked to correct their own answer. A useful next test is whether a person can give the requested amount without coaching.

### Silence, noise and service limits

- We played three seconds of silence and three seconds of noise alone for every language and question. None of the 18 cleared a check. Yaani returned 15 unclear decisions, one acknowledgement and **two wrong decisions**, both on the Hindi fee question. A wrong decision can cost an attempt. Nine controls produced a nonempty recognition result.
- During the initial parallel run, 167 of 284 audio trials returned busy with no decision. That included 74 clean, 82 noisy, six silent and five noise-only trials. We replayed only these failures once, serially, with identical WAV hashes. All completed. The first attempts and recoveries are both in the data. No completed decision was replaced. All 48 follow-ups completed on their first service attempt.
- This was a burst of API traffic. It does not measure production availability. The script now spaces requests out. Sarvam models and rate limits can change.

## How the samples were made

Three AI writers, one per language, each drafted 60 replies without the grader or its examples. We removed four matches before scoring. We compared normalised text against earlier items in the batch, 4,838 regression examples, 660 examiner replies and 36 earlier local probes. Normalisation used NFKC, lower case, letters, marks and numbers only, with Devanagari digits converted to ASCII. This removes exact matches after normalisation. Similar ideas and templates can still occur.

Three other AI instances labelled the shuffled replies without the writer labels or grader. They agreed on all 176 labels. All used the same model family. These labels express intended meaning and can share errors. The [frozen inputs](../tests/audio-audit/inputs.json) have 70 intended-correct answers, 45 mistakes, 36 uncertain replies and 25 acknowledgements. [Commit ba060ab](https://github.com/ArnavBallinCode/yaani/commit/ba060aba88b2c9b745048d1c894881b236c93816) fixed the labels, voices and noisy subset before grading.

- Bulbul v4 Flash generated 24 kHz WAVs with three English, three Hindi and two Marathi voices. The noisy subset has four correct, three wrong, two uncertain and one acknowledgement per question and language. We filtered at 300 Hz and 3,400 Hz, downsampled to 8 kHz, added seeded noise targeting 12 dB signal-to-noise ratio and resampled to 16 kHz. This is a synthetic stress test.
- The [Sarvam client](../apps/yaani/lib/sarvam.ts) ran Saaras v4 transcription and translation. The [session engine](../apps/yaani/lib/engine.ts) used the original speech and, for Hindi and Marathi, the English check. It called Prism where the grading rules requested it. We started at the relevant question, with one prior miss for the retry. The test bypassed the web interface, microphone, storage, site budgets and token issuance.
- Across both experiments there were 332 audio trials and 176 typed trials. The audio covers about 19 minutes of stimuli. Repeated voices, figures, noise variants, the same silence and service retries are not additional independent answers.

## Which recordings are in the spoken answer walkthrough?

[Follow a voice answer](https://yaani.angarkar.tech/sarvam) uses the same fictional course question and the fee explanation from the loan demo. Both replies in each language mention the right deposit. The uncertain speaker leaves the answer in doubt. The clear speaker explains why the loan falls short.

| Language | Asked again | Fee check passed |
|---|---|---|
| English | [en14](../apps/yaani/public/replies/en14.wav) | [en04](../apps/yaani/public/replies/en04.wav) |
| Hindi | [hi15](../apps/yaani/public/replies/hi15.wav) | [hi02](../apps/yaani/public/replies/hi02.wav) |
| Marathi | [mr15](../apps/yaani/public/replies/mr15.wav) | [mr01](../apps/yaani/public/replies/mr01.wav) |

These six Bulbul recordings are part of the first 153 replays. All six went through live Saaras and a successful Prism call. The page displays the original test scripts. It does not publish recognition transcripts or send audio for a new decision. Passing this question still leaves the late-charge check. The [verification test](../apps/yaani/test/sarvam-walkthrough.test.ts) matches each file hash, prompt, label and verdict to the saved run.

**Check this recording live** sends the selected public clip through a fresh, uncounted fictional loan session. The [replay](../apps/yaani/app/sarvam/replay.ts) confirms the sample marker before any answers, enters the face amount as a scripted first guess and moves through the explanations. It sends the audio only at the fee question. A live pass requires the service to advance to the second check. The replay stops there without agreeing, requesting a receipt or sending the host a token.

No mic is needed. The recognised words and decision stay on this page for the visit. Switching back to a completed example reuses that result. A new run can differ from the saved test. The page labels disagreement and offers the typed loan when the live check is unavailable. The [offline tests](../apps/yaani/test/live-example.test.ts) use real WAVs and loan sessions with a stand-in for speech recognition.

## Which recordings are in the short film?

The [42-second film](https://yaani.angarkar.tech/film/voices) uses the fictional loan’s recorded [late fee](../apps/yaani/audio/en/loan.late.mp3) and [two-instalment question](../apps/yaani/audio/en/loan.check2.mp3). The six replies come from the first replay batch. The timestamps show when each pair appears.

| Language | Starts at | A · Asked again | B · Accepted |
|---|---|---|---|
| English | 0:09.44 | [en35](../apps/yaani/public/replies/en35.wav) | [en27](../apps/yaani/public/replies/en27.wav) |
| Hindi | 0:19.04 | [hi36](../apps/yaani/public/replies/hi36.wav) | [hi24](../apps/yaani/public/replies/hi24.wav) |
| Marathi | 0:28.56 | [mr36](../apps/yaani/public/replies/mr36.wav) | [mr27](../apps/yaani/public/replies/mr27.wav) |

The film groups the uncertain reply first in each pair. The [listening exercise](https://yaani.angarkar.tech/listen) varies the order. The film uses the authored scripts, English captions, audio with adjusted volume, waveforms drawn from the recordings and decisions from the [saved replay](../tests/audio-audit/voice-replay.json). The six examples illustrate how the check works. They add no new trials to the results above.

## Verify the evidence

[Main results](../tests/audio-audit/results.json) · [Follow-up results](../tests/audio-audit/amount-results.json) · [Runner](../scripts/loan-audio-check.mjs) · [Checks](../tests/audio-audit.test.ts)

The decision records include clip hashes. The equality flag compares the recogniser's output to the authored text after normalising case and removing spaces and punctuation. It is sensitive to digits versus words. We omit speech recognition text and credentials.

You can [listen to 18 of the original Bulbul clips](../apps/yaani/public/replies). These are selected synthetic examples, six per language, with no participant recordings. For each language, the [pairs](../apps/yaani/app/listen/library.ts) cover a guess and a clear answer, an acknowledgement and a wrong amount, then two correct answers where the replay missed one. The [offline check](../apps/yaani/test/listen.test.ts) compares every WAV with its SHA-256 in both runs, checks the original script and verdict, and recomputes the duration and waveform. Use the full counts above to assess performance.

With Node 24 and dependencies installed, run the offline checks from the repository root.

```sh
npm test -- tests/audio-audit.test.ts apps/yaani/test/listen.test.ts
node scripts/loan-audio-check.mjs
node scripts/loan-audio-check.mjs --amounts
```

The last two commands show the plan without using credits. A **new paid run** needs ffmpeg and a server-side SARVAM_API_KEY in the environment. Use a fresh private directory for each experiment. Only use the recovery command if the corresponding run returned busy errors.

```sh
out=$(mktemp -d)
node scripts/loan-audio-check.mjs --spend "$out/main"
node scripts/loan-audio-check.mjs --spend "$out/main" --recover-busy
node scripts/loan-audio-check.mjs --spend "$out/short" --amounts
```

On newer revisions the original replies may already pass. The current follow-up runner therefore starts with three conflicting amounts to elicit the same clarification. For the original setup use [the historical runner](https://github.com/ArnavBallinCode/yaani/blob/f4c253eb7811ef6fb40858ae5c3e954c19eba950/scripts/loan-audio-check.mjs) at that revision. A fresh run may produce different speech or judgements. Keep its results separate from the historical files.

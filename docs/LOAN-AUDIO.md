# How Yaani handles unfamiliar loan answers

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

## Verify the evidence

[Main results](../tests/audio-audit/results.json) · [Follow-up results](../tests/audio-audit/amount-results.json) · [Runner](../scripts/loan-audio-check.mjs) · [Checks](../tests/audio-audit.test.ts)

The repository includes authored synthetic prompts and decision records with clip hashes. Speech recognition text, audio and credentials stay out of these files. The equality flag compares the recogniser's output to the authored text after normalising case and removing spaces and punctuation. It is sensitive to digits versus words.

With Node 24 and dependencies installed, run the offline checks from the repository root.

```sh
npm test -- tests/audio-audit.test.ts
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

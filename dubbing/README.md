# How Yaani uses Sarvam Content Studio

The homepage has a 40-second guide that shows how Yaani works, in the visitor's language. The launch film is in English with text on screen, so it doesn't help someone who can't read it.

| Step | How |
|---|---|
| Pictures | The real homepage, recorded once in each language while someone uses it |
| English voice | Bulbul |
| **Hindi voice** | **Content Studio's dubbing**, through its [API](https://docs.sarvam.ai/creative/api/dubbing/overview), on 26 December 2026. It kept the same speaker's voice in the new language |
| Marathi voice | Bulbul. The dub had a wrong amount, as described below |

We ran one dubbing job: 40 seconds of speech, from English into Hindi and Marathi, in the `common-indic` style. Its own subtitles are here unchanged: [hindi.srt](hindi.srt) and [marathi.srt](marathi.srt).

## What we checked, and what we changed

We read the subtitles, then had Saaras listen to the Hindi track and wrote down what it heard.

| Language | What we found | What we did |
|---|---|---|
| Hindi | All the amounts were right | Kept the dub |
| Hindi | "तुम्हें अपनी सहमति पता है" is hard to follow | Recorded that one line again with Bulbul, using the English speaker |
| Marathi | It said **56,400** where the loan gives **46,400** | Didn't use the dub. Bulbul recorded all seven lines |
| Marathi | It used "तू", which is too informal for a stranger | The new lines use "तुम्ही" |

This is why Yaani never lets a model have the last word on an amount. [guide.test.ts](../apps/yaani/test/guide.test.ts) now fails if the guide's written lines have different amounts in any language, or amounts that the homepage doesn't work out itself.

The Hindi and Marathi still need a fluent speaker's review.

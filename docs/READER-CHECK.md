# Can Yaani read the fee from a picture?

[Try this scan](https://yaani.angarkar.tech/read?sample=scan) · [Full-size PNG](../apps/yaani/public/examples/fictional-loan.png) · [Printable PDF](../apps/yaani/public/examples/fictional-loan.pdf) · [Source clauses](../packages/core/src/fixtures/public.ts)

Udaan Sample Finance is fictional. You can try this without sharing a real agreement.

1. Open the PNG and find the processing fee in clause 2. Opening the example makes no call to Sarvam.
2. Choose **Read this image with Sarvam**. Check the extracted words and figures against the original. Correct anything that looks wrong. The PDF has selectable text, so uploading that file can skip optical character recognition.
3. Choose **Explain** to send the checked text. Compare each explanation with its quote. If the scan fails, you can load the [original text](https://yaani.angarkar.tech/read?sample=1) separately.

## What happened on 27 December 2026

We tested the public API with the same fictional loan, using the existing [image conversion](../apps/yaani/lib/shrink.ts) and [document reader](../apps/yaani/lib/paper.ts). The sample button was added afterwards. Times below are IST.

- **04:07, one clean scan.** The browser converted the PNG to a 261,559-byte JPEG. The request took 6.1 seconds. All seven clauses appeared in the returned text after lowercasing and removing everything except letters and digits. All 17 digit groups, including clause numbers, appeared with their expected multiplicities. That count ignores grouping commas. Neither check establishes punctuation accuracy or performance on a handheld photograph.
- **04:07, separate text input.** We sent the original seven clauses for a summary. All three selected quotes matched the input literally. We got three English, two Hindi and three Marathi explanations. On one point, the Bengali translation was withheld and Urdu was available. English audio came back. This isolates the summary step from errors in the scan.
- **04:21, one point across all 14 languages.** We repeated the summary and chose the first English explanation containing a digit, from clause 2. All three quotes still matched the source. The selected explanation was available with audio in English, Hindi and Marathi, and as text in Assamese, Maithili and Urdu. The reader withheld that translation in Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu. No speech was requested for missing translations.

- **04:39, same selection rule after the change.** Clause 2 again supplied the first numeric explanation. This time all 14 languages returned a line. The 11 that support speech returned an MP3. Within this run, eight Mayura renderings failed validation and a second rendering from Sarvam Translate passed for each. The three text-only languages used Sarvam Translate directly. The [two runs](../tests/reader/availability.json) used different summaries, so only the fallback results within the second run compare the same English input.

These are observations of availability. They do not measure the quality of a translation, the listener’s understanding or how often the service will be available. A fluent speaker still needs to review the results.

## Repeat the complete scan

[Read the check](../scripts/check-scan.mjs). With Node 24 or later, run `node scripts/check-scan.mjs` to check the local image without contacting a service. Adding `--live` sends the original public PNG to the deployed reader and uses the site's real Sarvam allowance. This is a manual check. CI uses the saved observations.

The script stops if the image changes, any whole clause is missing, a quote cannot be located in the extracted text, or a service call fails. It asks for every selected point in each language, then tests the first available audio in each supported language. The API check sends the PNG directly. The web page first resizes it in the browser and lets the reader inspect and edit the words.

### From the scan to the spoken answer

At 04:42 IST we ran the entire chain once on [the public service](https://yaani.angarkar.tech/benchmarks#scan). All seven clauses were present after the same normalisation. We sent that extracted text directly to the summary service. All three selected quotes matched the extracted text literally.

| Language group | Explanations returned | What happened |
| --- | ---: | --- |
| English, Hindi and Marathi | 8 of 9 | One Hindi rendering was unavailable. The reader can still show the original. |
| Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu | 24 of 24 | No initial Mayura rendering passed every check. The same checks passed for the second rendering of each line, from Sarvam Translate. |
| Assamese, Maithili and Urdu | 9 of 9 | Sarvam Translate handled these directly. These languages are text-only in Yaani. |

That is **41 of 42** point and language combinations for one document. For the first available explanation in each of 11 spoken languages, the API returned a nonempty audio response with an MP3 header. The [saved results](../tests/reader/scan.json) record availability. We did not evaluate the pronunciation, measure user comprehension or establish performance on other documents.

The [sample test](../apps/yaani/test/sample-scan.test.ts) pins the tested PNG by SHA-256 and compares the printable PDF to the public fixture. A real run may select different points. The reports contain only test metadata, counts and statuses.

## Checking one clause across languages

[Compare 13 explanations and hear 10 voices](https://yaani.angarkar.tech/benchmarks#languages). The example is clause 6 of the fictional Udaan loan. The charge for repaying early is 4% of the outstanding principal. See [the original image](../apps/yaani/public/examples/fictional-loan.png) and [the fixture](../packages/core/src/fixtures/public.ts).

At 05:11 IST on 27 December we repeated the image test on [revision 1587f12](https://github.com/ArnavBallinCode/yaani/tree/1587f12). All seven clauses matched. Document AI supplied the text directly to the reader. Both selected quotations were present literally. The reader selected two points this time, so this is a separate observation from the earlier three-point run.

- The service originally returned the early closure clause in 14 languages. The processing fee was available in 13. Its Tamil explanation was withheld. Both Hindi explanations passed. We cannot infer whether a particular Hindi line used a retry from the returned data.
- For the eight languages with two possible translation models, Sarvam Translate provided 15 of 16 numeric renderings as the first choice. The other slot remained empty. No claim about speed or model quality follows from a single document.
- We selected the point available in the most languages before requesting speech. On a tie we preferred the fee. This differs from the general check script, which requests the first available point in each language. We kept the original wording returned by the service and discarded all signatures.
- The eleven Bulbul MP3 files decoded to 94.176 seconds in total. They range from 6.936 to 10.224 seconds. The Tamil version preserved the percentage but called a charge interest. We withheld its text and audio, kept the original observation, and added a [regression test](../apps/yaani/test/summary-more.test.ts). The remaining ten recordings appear beside their source. Assamese, Maithili and Urdu are text only. We have no independent pronunciation or fluency ratings.

We also checked language selection through the same endpoint as the help panel. Before withholding the Tamil example, we decoded each of the eleven original recordings to mono 16 kHz PCM16 WAV, started the help panel in Hindi for English audio and English for the other ten clips, and sent each clip once. Its service uses Saaras in automatic language mode and Yaani's language rules. It [chose the intended language in all eleven cases](../tests/reader/language-test.json). We kept the chosen language and a script check and discarded the words it heard. This does not measure transcription accuracy, financial comprehension or performance in noise.

[Observed counts and audio hashes](../tests/reader/recheck.json) · [Explanations](../apps/yaani/app/benchmarks/reading.json) · [Offline checks](../apps/yaani/test/saved-reading.test.ts). Run `npm test -- apps/yaani/test/saved-reading.test.ts` to check the fixture, figures, 13 retained language versions, 10 audio hashes, the withheld Tamil file and the original language outcomes without using service credits.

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

The last two checks used different summaries. These are individual observations of availability. They do not measure the quality of a translation, the listener’s understanding or how often the service will be available. A fluent speaker still needs to review the results.

The [sample test](../apps/yaani/test/sample-scan.test.ts) pins the tested PNG by SHA-256 and compares the printable PDF to the public fixture. A real run may select different points. Only counts, timing and file metadata were retained from the calls.

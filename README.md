<img src="assets/icon.svg" width="64" height="64" alt="">

# Yaani

Yaani ("in other words") explains the terms that cost people money, aloud and in their own language, then checks that they understood before they agree.

Built for the Sarvam Year-End Hackathon, 25–30 December 2026.

![A long loan agreement beside Yaani's check in Hindi. After a wrong answer, a small hooded helper circles the Rs. 3,600 fee and highlights the Rs. 76,400 that arrives.](assets/screenshots/agreement.webp)

After a wrong answer, Yaani goes back to the exact line, explains it, and asks again with a different amount.

## Try it

[Watch the loan film (1:22)](https://yaani.angarkar.tech/#film) · [Reproduce the walkthrough](docs/SUBMISSION.md)

| What | Where |
|---|---|
| Compare two loan offers and try a change | https://yaani.angarkar.tech/offers |
| Ask about paperwork or compare pay-later costs | https://yaani.angarkar.tech/lens |
| Find how long you have to cancel, and put the last safe day in your calendar | https://yaani.angarkar.tech/cancel |
| Optional money records in this browser | https://yaani.angarkar.tech/savings |
| Sample loan, the main demo | https://yaani.angarkar.tech/demo/loan |
| Long agreement with a compact check before signing | https://yaani.angarkar.tech/demo/agreement |
| Sample gym | https://yaani.angarkar.tech/demo/gym |
| Developer portal: put the check on your own terms | https://yaani.angarkar.tech/portal |
| Developer docs | https://yaani.angarkar.tech/docs |
| Yaani website | https://yaani.angarkar.tech |
| Paste your own terms | https://yaani.angarkar.tech/read |
| Summary of a page, on made-up terms | https://yaani.angarkar.tech/sample |
| Compare what a seller said with what the paper says | https://yaani.angarkar.tech/compare |
| What a loan really costs, with the letter to send | https://yaani.angarkar.tech/loan |
| Chrome extension | https://yaani.angarkar.tech/yaani-extension.zip |

Udaan and Dumroo are made-up companies. No money moves.

On the loan page, pick Hindi, Marathi or English and guess how much reaches your bank. Then try answering a question with "yes, I understood": Yaani asks again.

**What to look at first:** the [long agreement](https://yaani.angarkar.tech/demo/agreement). Yaani's helper walks through the document as it talks, takes out a marker to circle the amounts, and writes the sums. Answer the first question wrongly ("yes, 80,000") and watch it go back to the exact line. Tap the helper while it talks to ask "why?", and it answers from the terms, then carries on.

## Sarvam products it uses

| Product | What it does in Yaani |
|---|---|
| Sarvam 105B | Picks the lines that matter in a page, matches a promise to the paper, suggests clauses in the portal and helps answer questions about the terms |
| Sarvam Prism | Judges whether an answer in the person's own words shows that they understood, and checks that an explanation matches its line |
| Saaras | Turns spoken answers and questions into text |
| Bulbul | Reads explanations, questions and summaries aloud |
| Document AI | Reads terms from a photo or a scan |
| Mayura and Sarvam Translate | Put page summaries into eleven more Indian languages |
| Dictate | Tidies a longer spoken account of what the seller promised, on `/compare` |
| Token Factory | Runs Gemma as a second reader before `/compare` says that a promise isn't in the paper |

All of these calls are in [`apps/yaani/lib/sarvam.ts`](apps/yaani/lib/sarvam.ts). Code, not a model, decides every number.

## What it looks like

Every company in these pictures is made up.

| What a gym really costs | What you agreed to, in one place |
|---|---|
| ![The gym sample. The guess of ₹18,000 is struck out and ₹19,000 shown, with the sum written beside the terms.](assets/screenshots/gym.webp) | ![The end of the check in Hindi, listing the amounts that matter.](assets/screenshots/result.webp) |

| The developer portal | A summary of any page |
|---|---|
| ![The portal. The terms are on the left with clauses highlighted, and each question waits for approval on the right.](assets/screenshots/portal.webp) | ![The summary panel in Hindi beside the terms of a music plan.](assets/screenshots/summary.webp) |

| On a phone, in Hindi | On a phone, in Marathi |
|---|---|
| <img src="assets/screenshots/phone-hindi.webp" width="300" alt="The loan check on a phone in Hindi, with the helper circling the amount that arrives."> | <img src="assets/screenshots/phone-marathi.webp" width="300" alt="The loan check on a phone in Marathi, with the helper beside the sum 80,000 − 3,600 = 76,400."> |

## Progress

As of 26 December 2026.

| Part | State |
|---|---|
| Loan check: guess, reveal, explanations, two questions, agree | Live |
| Gym check | Live |
| Hindi, Marathi and English, speaking or typing | Live. The Hindi and Marathi still need a fluent speaker's review |
| One script tag for any site, with one-time passes checked by the site's server | Live |
| A small helper that marks the exact words while it explains, and goes back to them after a wrong answer | Live |
| Developer portal: upload terms, approve questions, get a site key | Live. New lines in Hindi and Marathi need a fluent speaker's review |
| Ask your own question, typed or spoken, even in the answer box: answered from the terms with the exact line, then Yaani asks its question again | Live. Tried with real questions in all three languages |
| Tap the helper to interrupt it, ask follow-ups such as "why?", then carry on from the same sentence | Live. Tried with about 175 real Sarvam questions in all three languages. The new Hindi and Marathi lines need a fluent speaker's review |
| Read terms from a photo, scan or PDF, and compare what you were told with what the paper says | Screens at `/compare` and `/loan` |
| Receipt the person can keep or delete | Live |
| Summary of any page or selected text, in English, Hindi and Marathi | Live. The Hindi and Marathi need a fluent speaker's review |
| The same summary in Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu, read and spoken | Live. Bengali, Tamil and Telugu tried once with real Sarvam translations. The other five and all the voices are untried, and every new language needs a fluent speaker's review |
| The same summary in Assamese, Maithili and Urdu, to read only, because Sarvam has no voice for them | Live. Each tried once with real Sarvam translations. Each needs a fluent speaker's review |
| One script tag that adds the summary to any site | Live |
| Chrome extension for the summary | Works when loaded by hand. Not in the Chrome Web Store yet. [How to publish it](docs/CHROME_WEB_STORE.md) |
| Compare a promise with the paper: say what you were told, add a photo or PDF, and see each promise beside its line | Tried with real Sarvam answers and computer voices. The Hindi and Marathi need a fluent speaker's review |
| On that page, Dictate tidies what you say, and a second AI model reads the paper again before Yaani says that a promise isn't in it | Live. Tried once with real Sarvam answers and a computer voice |
| Find the line that lets you cancel, count the days left and add the last safe day to a calendar | Code reads the line and counts the days. It uses the strictest count, and leaves out anything unclear. The Hindi and Marathi need a fluent speaker's review |
| Loan cost, optional practice and a downloadable report with a draft letter | Code does the sums. The Hindi and Marathi need a fluent speaker’s review |
| Check I understood on a page or pasted terms | Available when two distinct terms support a clear question in the chosen language |

**Tested on the live site:** typed passes in all three languages, spoken Hindi and Marathi passes using computer voices, "yes, I understood" asked again, wrong answers sent to a person, and fake or reused passes refused.

**Not tested yet:** speaking on a real iPhone or Android phone, and real people's voices.

### Check a loan

Open `/loan` or use **Is this a loan? Check its cost** in `/compare` to reuse the paper in the same tab. Type four figures, paste terms or add a photo or PDF. Hide personal details before uploading. Yaani may send files to Sarvam to read them.

Check each suggested figure against its highlighted line and the actual bank credit. Fill in missing numbers. The quoted rate and total fees listed in the Key Facts Statement are optional and always entered by hand. You can practise with your figures, copy the letter or download a private text report with a follow-up date and status. Download before leaving the calculator. Yaani doesn't save the report, send the letter or schedule reminders.

## Add the summary to a site

```html
<script src="https://yaani.angarkar.tech/summary.js" async></script>
```

That is all: no sign-up and no key. Visitors get an "Explain this page" button, and selecting text offers to explain just that. Put `data-yaani-terms` on the element that holds your terms to read only that, and add `<div class="yaani-summary"></div>` to choose where the button goes.

## Use it on any other site

Unzip the extension (or use `apps/extension`), open `chrome://extensions`, turn on Developer mode, choose "Load unpacked" and pick the folder. Then press the Yaani button on any page, or select text and choose "Explain with Yaani". It reads a page only when asked. It cannot read Chrome's own pages. In a PDF, select text and right-click.

On a phone, open `/read` and paste the terms. Remove personal information first. Yaani sends them for analysis only when you press Explain.

When two points cover distinct topics, choose **Check I understood**. Pick the term that applies to a situation or type its number. Yaani shows the evidence and offers a different situation after a mistake. Neither the summary nor this practice can unlock an Agree button.

## Add the check to a site

```html
<script src="https://yaani.angarkar.tech/v1.js" async defer></script>

<form action="/apply" method="post">
  <div class="yaani" data-sitekey="YOUR_SITE_KEY"></div>
  <button type="submit">Agree</button>
</form>
```

After a pass, the form carries a one-time token in `yaani-response`. Your server must check it with `POST /api/v1/siteverify` before accepting anything. The locked button alone is not protection. `apps/yaani/app/demo/loan` and `apps/yaani/lib/demo.ts` are a working example.

Get a site key in the [portal](https://yaani.angarkar.tech/portal): add your terms as a PDF or text, pick the clauses that cost money, approve the questions and publish. Yaani suggests clauses, but code reads every figure from your terms and works out every answer. It handles five kinds of clause so far, listed in [the specification](docs/SPEC.md#8-developer-portal).

## Setup

Needs Node 24. Copy `.env.example` to `.env` and add a Sarvam API key. Without a key, typing still works and speaking does not.

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev -w @yaani/web   # http://localhost:3000, with the samples at /demo/loan and /demo/gym
```

## Deploy

Merge to `main`. When the tests, types and build pass, GitHub Actions deploys to https://yaani.angarkar.tech and then runs `node scripts/check-live.mjs`, which fails the run if the live site is broken. To deploy again without a change, press "Run workflow" on the CI action.

It uses one GitHub secret, `NETLIFY_AUTH_TOKEN`. The app's own secrets stay in Netlify. To go back, open the site's Deploys page in Netlify and publish an earlier one.

## Layout

| Path | Purpose |
|---|---|
| `apps/yaani` | Website, widget, `v1.js` and the API |
| `apps/extension` | Chrome extension. `page.js` is shared with `/summary.js` |
| `apps/yaani/app/demo` | Fictional sample companies. They use the public script and token check, like any other site |
| `apps/yaani/app/portal` | Developer portal. Its rules are in `apps/yaani/lib/portal.ts` |
| `packages/core` | Pure functions: reading amounts, grading, quotes, building questions from terms, and the words Yaani says |
| `docs` | [Requirements](docs/BRD.md) and [specification](docs/SPEC.md) |

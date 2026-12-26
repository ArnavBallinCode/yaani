<img src="assets/icon.svg" width="64" height="64" alt="">

# Yaani: the Agree button that opens only when you understand

You borrow ₹80,000. A line in the agreement takes ₹3,600 first, so ₹76,400 reaches your bank. It's easy to miss that and tap **I agree**.

Yaani ("in other words") keeps that button locked. It explains the terms that cost you money, aloud, in Hindi, Marathi or English. Then it asks a real question, and you answer in your own words. "Yes, I understood" doesn't open it.

| Locked | You know what reaches your bank |
|---|---|
| <img src="assets/screenshots/locked-phone.webp" width="300" alt="Yaani's homepage on a phone. It asks how much of an ₹80,000 loan reaches your bank, above a grey, locked I agree button."> | <img src="assets/screenshots/open-phone.webp" width="300" alt="The same page after the right answer. The helper has marked the ₹3,600 fee and written the sum, and the I agree button is blue and open."> |

## Try it in 30 seconds

1. Open **https://yaani.angarkar.tech** and tap **I agree**. It stays locked.
2. Tap **Yes, I understood**. Still locked.
3. Tap **₹80,000**. Yaani marks the line that takes the fee, then asks again with a different loan.
4. Give the right amount. The button opens.

**With your voice, about 90 seconds:** open the [sample loan](https://yaani.angarkar.tech/demo/loan), pick a language and answer aloud. You can type instead at any point.

[Watch the film (1:22)](https://yaani.angarkar.tech/#film) · [Reproduce the walkthrough](docs/SUBMISSION.md)

Every company in the samples is made up. No money moves.

## What is new here

- **It checks the person as well as the paper.** Yaani explains a term, then makes sure you can use it.
- **A wrong answer teaches.** Yaani goes back to the exact line, explains it another way and asks with different numbers, so repeating an answer doesn't work.
- **The website's own button depends on it.** One script tag adds the check to a site, and that site's server confirms a one-time pass before it accepts anything.
- **Code decides every number.** A model never does the sums, and every claim shows the line it came from.

## Built with Sarvam

<a href="https://www.sarvam.ai"><picture><source media="(prefers-color-scheme: dark)" srcset="https://assets.sarvam.ai/assets/brand/logos/sarvam-wordmark-white.svg"><img src="https://assets.sarvam.ai/assets/brand/logos/sarvam-wordmark-black.svg" width="190" alt="Sarvam"></picture></a>

Yaani uses eleven Sarvam products and models. On [/compare](https://yaani.angarkar.tech/compare), six of them work on one question: is what you were told really in the paper?

![Dictate tidies what you were promised, Document AI reads the photo, Sarvam 105B finds the line, Sarvam Prism scores whether it agrees, Token Factory asks a second reader before Yaani says a promise isn't there, and Bulbul reads the result aloud. Yaani's code compares every amount.](assets/screenshots/sarvam-together.webp)

| Product | What it does in Yaani | Without it |
|---|---|---|
| Saaras | Turns spoken answers and questions into text | You could only type |
| Bulbul | Reads explanations, questions and summaries aloud | You would have to read everything yourself |
| Sarvam Prism | Judges whether an answer in your own words shows that you understood, and checks that an explanation matches its line | Only exact amounts could be marked, not a sentence |
| Sarvam 105B | Picks the lines that matter, matches a promise to the paper, and helps answer questions about the terms | No summaries, no promise check, no "why?" |
| Document AI | Reads terms from a photo or a scan | Paper would have to be typed in |
| Mayura | Puts page summaries into Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu | Eight fewer languages |
| Sarvam Translate | Puts page summaries into Assamese, Maithili and Urdu | Three fewer languages |
| Dictate | Tidies a longer spoken account of what the seller promised, on `/compare` | Raw speech, with its stops and repeats |
| Token Factory | Runs Gemma as a second reader before `/compare` says that a promise isn't in the paper | One model's word for it |
| Voice Agents | Plays the pushy loan agent you talk to on `/practice`. Our code decides which questions you asked | You could only practise by typing |
| Cowork | Drafted what the agent says in four typed practice situations. We [checked all 84 lines and changed 18](cowork/README.md), and our code sets every figure | One practice loan instead of five |

The practice call opens from [`practice-service.ts`](apps/yaani/lib/practice-service.ts), which limits how many can be made. The voice call isn't switched on for the public site yet, so typing is what you will find there. The rest of these calls are in [`apps/yaani/lib/sarvam.ts`](apps/yaani/lib/sarvam.ts). If one fails, Yaani says so and offers typing.

## 14 languages, 11 of them spoken

| Language | Check: answer aloud or type | Page summary | Read aloud |
|---|---|---|---|
| Hindi, Marathi, English | Yes | Yes | Yes |
| Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil, Telugu | Not yet | Yes | Yes |
| Assamese, Maithili, Urdu | Not yet | Yes | Not yet: Sarvam has no voice for them |

Try them on [/read](https://yaani.angarkar.tech/read). The check has to judge what you mean, so each language needs its own testing before we offer it there. The newer voices haven't been checked by a fluent speaker yet.

## What we measured

| Check | Result |
|---|---|
| Automated tests, run before every deploy | 1,283 pass |
| Quotes from ten public pages, first run on 25 December | 38 of 39 matched the page word for word. Code drops any quote that doesn't match |
| Questions asked by interrupting the helper | About 175 real Sarvam questions across three languages |
| Fake or reused passes on the live site | Refused |

## What it can't do yet

- Nobody has tested it on a real phone's microphone, or with a wide range of real voices. Spoken passes so far used computer voices.
- The spoken check works in Hindi, Marathi and English. The other eleven languages have summaries only.
- The Hindi, Marathi and newer languages still need a fluent speaker's review.
- A pass is evidence that someone understood. It isn't legal proof, and Yaani never tells you whether to sign.

## More tools

| When | What | Where |
|---|---|---|
| Before you sign | Compare what a seller said with what the paper says | [/compare](https://yaani.angarkar.tech/compare) |
| | Hear what could cost you, in English or 13 Indian languages | [/read](https://yaani.angarkar.tech/read) |
| | Compare two loan offers | [/offers](https://yaani.angarkar.tech/offers) |
| | Ask questions about rent, insurance, gym or card terms | [/lens](https://yaani.angarkar.tech/lens) |
| | Practise with a pushy, made-up loan agent, and find the three costs it hides until you ask. Pick a personal loan, loan app, gold loan, phone on EMI or loan with insurance, or paste your own loan terms | [/practice](https://yaani.angarkar.tech/practice) |
| After you sign | What a loan really costs, with the letter to send | [/loan](https://yaani.angarkar.tech/loan) |
| | Days left to cancel, with the last safe day for your calendar | [/cancel](https://yaani.angarkar.tech/cancel) |
| | Money records kept in your browser | [/savings](https://yaani.angarkar.tech/savings) |
| For websites | Portal, docs and the check inside a [long agreement](https://yaani.angarkar.tech/demo/agreement) or a [gym plan](https://yaani.angarkar.tech/demo/gym) | [/portal](https://yaani.angarkar.tech/portal), [/docs](https://yaani.angarkar.tech/docs) |
| | Summary of any page | [Sample](https://yaani.angarkar.tech/sample), [Chrome extension](https://yaani.angarkar.tech/yaani-extension.zip) |

In the long agreement, Yaani's helper walks through the document as it talks and circles the amounts. Tap it to ask "why?". It answers from the terms, then carries on.

![A long loan agreement beside Yaani's check in Hindi. After a wrong answer, Yaani's paper helper has circled the Rs. 3,600 fee and the Rs. 76,400 that arrives, and stands beside the sum.](assets/screenshots/agreement.webp)

The helper is one page of the agreement. It folds into a paper plane to reach a line, then rolls itself into a marker to highlight, underline or circle what matters:

![A paper character folds into a plane, flies to the fee line, rolls into a yellow marker to highlight it, then unrolls beside the sum ₹80,000 − ₹3,600 = ₹76,400.](assets/screenshots/paper-plane.gif)

Built for the Sarvam Year-End Hackathon, 25–30 December 2026.

## What it looks like

Every company in these pictures is made up.

A real practice call in Hindi. The agent gives a cost only when it is asked:

![The practice call with 23 seconds left. Asked in Hindi whether a fee is cut and how much reaches the bank, the made-up agent answers ₹3,600 and ₹76,400, and pushes for a yes each time.](assets/screenshots/practice-call.webp)

| What a gym really costs | What you agreed to, in one place |
|---|---|
| ![The gym sample. The guess of ₹18,000 is struck out and ₹19,000 shown, with the sum written beside the terms.](assets/screenshots/gym.webp) | ![The end of the check in Hindi, listing the amounts that matter.](assets/screenshots/result.webp) |

| The developer portal | A summary of any page |
|---|---|
| ![The portal. The terms are on the left with clauses highlighted, and each question waits for approval on the right.](assets/screenshots/portal.webp) | ![The summary panel in Hindi beside the terms of a music plan.](assets/screenshots/summary.webp) |

| On a phone, in Hindi | On a phone, in Marathi |
|---|---|
| <img src="assets/screenshots/phone-hindi.webp" width="300" alt="The loan check on a phone in Hindi, with the helper beside the sum and the amount that arrives circled."> | <img src="assets/screenshots/phone-marathi.webp" width="300" alt="The loan check on a phone in Marathi, with the helper beside the sum 80,000 − 3,600 = 76,400."> |

## Progress

<details>
<summary>State of each part, as of 26 December 2026</summary>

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
| Pick a language on the first visit, then read the homepage and the portal's first pages in it | English, Hindi and Marathi. The portal's editor and the docs are still in English. The Hindi and Marathi need a fluent speaker's review |
| Practise with a made-up loan agent | Typing works with a fixed script, and code decides which questions were asked. There are five made-up offers, and you can practise with your own loan terms by typing: code takes the figures from clear, simple lines, and leaves out any cost it can't read. The voice call worked in one real Hindi call with a computer voice: the agent gave all three figures correctly and the page found all three questions. English and Marathi calls are untried, and it isn't on the public site yet. [How to set it up](docs/PRACTICE-CALL.md). The Hindi and Marathi need a fluent speaker's review |
| Find the line that lets you cancel, count the days left and add the last safe day to a calendar | Code reads the line and counts the days. It uses the strictest count, and leaves out anything unclear. The Hindi and Marathi need a fluent speaker's review |
| Loan cost, optional practice and a downloadable report with a draft letter | Code does the sums. The Hindi and Marathi need a fluent speaker’s review |
| Check I understood on a page or pasted terms | Available when two distinct terms support a clear question in the chosen language |

**Tested on the live site:** typed passes in all three languages, spoken Hindi and Marathi passes using computer voices, "yes, I understood" asked again, wrong answers sent to a person, and fake or reused passes refused.

</details>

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

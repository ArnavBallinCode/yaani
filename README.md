<h1><a href="https://yaani.angarkar.tech"><picture>
  <source media="(prefers-color-scheme: dark) and (min-width: 601px)" srcset="assets/readme/header-wide-dark.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/header-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="assets/readme/header-phone-light.svg">
  <img src="assets/readme/header-wide-light.svg" width="100%" alt="Yaani: the Agree button that opens only when you understand">
</picture></a></h1>

**Spot costly terms before you agree.** Yaani reads a loan, rental agreement, subscription or policy aloud in your language. Ask a question in your own words and check the exact lines behind the answer. If a date or amount depends on missing information, Yaani asks for it or tells you what it cannot verify.

<a href="https://yaani.angarkar.tech"><img src="assets/readme/button-try.svg" height="46" alt="Try it live"></a>&nbsp; <a href="https://yaani.angarkar.tech/#guide"><img src="assets/readme/button-guide.svg" height="46" alt="See how it works (0:40)"></a>

**Would an ₹80,000 loan cover an ₹80,000 course?** In our fictional example, a ₹3,600 fee comes out first. Only ₹76,400 reaches the bank. A website can [embed Yaani](https://yaani.angarkar.tech/docs) to ask the borrower to apply those terms before signing. A bare “yes” leaves Agree locked. Passing the questions still leaves the decision to the borrower.

**Try saying “Yes, I understood” on the [homepage](https://yaani.angarkar.tech/).** Agree stays locked. Pick the wrong amount and the fee is explained. Try the same reasoning on a different loan.

**Watch:** [the agreement and two real questions (1:30)](https://yaani.angarkar.tech/film/agreement) · [two people ask four loan questions (0:43)](https://yaani.angarkar.tech/film/community)

## Try it in 30 seconds

1. Open **https://yaani.angarkar.tech** and tap **I agree**. It stays locked.
2. Tap **Yes, I understood**. Still locked.
3. Tap **₹80,000**. Yaani marks the line that takes the fee, then asks again with a different loan.
4. Give the right amount. The button opens.

### Now try to fool it, in 90 seconds

Open the [sample loan](https://yaani.angarkar.tech/demo/loan) and pick one of 11 languages. Speak, or type any of these.

| Yaani asks | You answer | What happens |
|---|---|---|
| "You need the full ₹80,000 for a course fee. Will the money from this loan cover it?" | `Yes, I understood` | Stays locked. That isn't an answer |
| | `Yes, it covers the fee` | Wrong. It goes back to the fee line, then asks with a different course fee |
| | `No, only 76,400 reaches me`, `नहीं, 3,600 कम पड़ेंगे` or, in Tamil, `இல்லை, 3,600 ரூபாய் குறையும்` | Right. It moves to the next question |
| "You miss two instalments. How much extra will you pay in charges?" | `500` | Wrong. That's the charge for one |
| | `maybe 1,000` | Stays locked. A guess doesn't count |
| | `1,000 extra` or `दो बार का मिलाकर 1000` | Right. **Agree opens** |

Every company in the samples is made up. No money moves.

## A worked example: "the money doubles"

An agent sells a savings policy. This is what [our sample](https://yaani.angarkar.tech/compare) says you were told, and what Yaani found in the policy's own words when we ran it on the live site on 29 December 2026. The company is made up. The answers are real, and shortened here.

| The agent said | Yaani found in the paper |
|---|---|
| "I pay 50,000 a year for only **5 years**" | You pay for **10 years**. That is ₹2,50,000 more than you were told |
| "**The money doubles**" | You pay ₹5,00,000 and ₹5,40,000 is guaranteed after 15 years. That is **₹40,000 more**, not double |
| "It's like a **fixed deposit**" | It's a life insurance policy, not a fixed deposit |
| "I can take it out **any time**" | Leave in the third year and you get **35%** of what you paid |
| "I also get a **free smartwatch**" | The paper doesn't say so. Ask for it in writing |

Then we asked about the bonus: "If the bonus is 4.5% a year, how much do I get in all?"

<p><a href="https://yaani.angarkar.tech/compare"><picture>
  <source media="(max-width: 600px)" srcset="assets/readme/example-phone.webp">
  <img src="assets/readme/example-wide.webp" width="100%" alt="Yaani's answer: if the bonus is 4.5% every year for 15 years, it comes to about ₹3,64,500. Then about ₹9,04,500 comes back in all. Only ₹5,40,000 of that is fixed. If the bonus comes at the end, your money grows by about 5.7% a year. The paper says the bonus rate is not guaranteed. The six lines it used are marked in yellow.">
</picture></a></p>

Our code does the sum: ₹5,40,000 × 4.5% × 15 years = ₹3,64,500. The paper gives the rule but no rate, so Yaani asks for the rate you were told and never makes one up.

**₹9,04,500 back for ₹5,00,000 sounds like a lot.** Over 15 years, it's about 5.7% a year. Without the bonus, which nobody guarantees, it's about 0.7%. Yaani shows both, so you can compare them with a fixed deposit.

**Try it yourself:** open [Compare](https://yaani.angarkar.tech/compare), tap **Try a made-up example**, then **Compare**. Type `4.5` in the bonus box.

## What real people changed

[**What did “cash out” mean?**](https://yaani.angarkar.tech/benchmarks#field) A [first-time user](https://yaani.angarkar.tech/film/field) asked in Hindi when he could break his policy. Try both interpretations on a fictional agreement and see which date the document can support.

<a href="https://yaani.angarkar.tech/film/field#screens"><img src="apps/yaani/public/screens/field-payout.jpg" width="49%" alt="A close-up in the Hindi field recording shows the term and payout lines."></a>
<a href="https://yaani.angarkar.tech/benchmarks#field"><img src="apps/yaani/public/screens/policy-choices.png" width="43%" alt="Separate fictional replay. Yaani asks about the first payout or closing early."></a>

Reviewers on X and Discord showed us more. [Every comment, and what we changed](docs/COMMUNITY.md)

| What they told us | What Yaani does now |
|---|---|
| The amounts disappeared when the next question came | The course fee and the deposit stay above the answer box |
| The practice agent "kept repeated the same pushy lines" | It answers what you just said, and never uses the same push twice in a call |
| "Need some intelligence to figure out what the user asked" | Sarvam Prism reads each question. On 540 new lines, it heard 311 of the 327 questions about a hidden cost. Our word lists alone heard 243 |

## Why Yaani

| You might ask | Our answer |
|---|---|
| **Does it work?** | Yes, from start to finish. On the [sample loan](https://yaani.angarkar.tech/demo/loan) you hear the costly line, answer, get asked again if you're wrong, and then agree. More than 4,500 automated tests run before every deploy |
| **Is Sarvam at the heart of it?** | Without Sarvam there is no spoken check: Bulbul asks, Saaras listens and Prism judges what your words mean. [Twelve Sarvam products and models](#built-with-sarvam) have a job here |
| **Does it solve a real problem?** | For personal and small-business loans, [RBI already tells lenders](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12663&Mode=0) to explain the key facts in a language the borrower understands, and to get an acknowledgement that they understood. A tick box shows only that someone tapped it. Yaani asks for an answer **before** they agree, while they can still walk away |
| **What's new here?** | Many tools summarise terms. Yaani checks that *you* can use them, and keeps the button locked until you can. Then a Sarvam agent [tries to trick it](docs/EVIDENCE.md), and we publish what got through |
| **Why not just ask a chatbot?** | We tried it. Sarvam 105B alone, given the right answer and our rules, follows people better than Yaani does: it accepted 574 of 576 right answers at once, and Yaani 314. But it also said “understood” about **159 of 1,078** answers that were wrong, unsure or empty, and about **34** when it could think first. Yaani let **1** through. [See the test](docs/EVIDENCE.md#what-if-a-chatbot-decided) |
| **Is it easy to use?** | Speak or type, in 11 languages. A helper points at the exact words. Page summaries come in 14 languages, and any website can add the check with one script tag |

### Why ask, instead of only explaining?

Because hearing an explanation isn't the same as understanding it. Nurses and doctors use a method called **teach-back**: they ask the patient to explain it in their own words. In a [review of 20 studies](https://doi.org/10.1371/journal.pone.0231350), it helped in 19. Yaani brings the same idea to the moment before you agree. Those studies were about health, and we haven't measured our own effect on borrowers yet.

## How it works

<p><a href="https://yaani.angarkar.tech/#guide"><picture>
  <source media="(prefers-color-scheme: dark) and (min-width: 601px)" srcset="assets/readme/steps-wide-dark.webp">
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/steps-phone-dark.webp">
  <source media="(max-width: 600px)" srcset="assets/readme/steps-phone-light.webp">
  <img src="assets/readme/steps-wide-light.webp" width="100%" alt="Two moments of the check in Hindi. After a wrong answer, the ₹3,600 fee is marked, the sum ₹80,000 − ₹3,600 = ₹76,400 stands beside it, and the button stays locked. Asked again about ₹50,000, the right answer is ₹46,400 and the button opens.">
</picture></a></p>

*The check in Hindi, from the [40-second guide](https://yaani.angarkar.tech/#guide).* [Watch in 58 seconds](https://yaani.angarkar.tech/film/short) · [See the fee and the retry in two 15-second clips](https://yaani.angarkar.tech/film/embed#clips) · [Open the screenshots](https://yaani.angarkar.tech/film#screens)

1. **Hear it.** Yaani reads the costly line aloud, in your language.
2. **Say it back.** It asks a real question, and you answer in your own words.
3. **Not yet?** It strikes out the words that were wrong, goes back to the exact line, explains it another way and asks with new numbers.
4. **Agree opens.** The website's own server checks a one-time pass before it accepts anything.

**The AI listens. Code decides.**

```mermaid
flowchart TD
  A["You answer aloud or by typing"] --> B["Saaras writes down speech, and Sarvam Prism judges the meaning"]
  B --> C["Our code checks every amount and decides"]
  C -- "You understood" --> D["Agree opens"]
  C -- "Not yet" --> E["Bulbul explains the exact line, then asks with new numbers"]
```

### What could go wrong, and what stops it

| What could go wrong | What stops it |
|---|---|
| Someone says yes without reading | "Yes, I understood" never opens the button |
| They guess, or repeat a number they just heard | "Maybe" doesn't count, and after a mistake the next question has different numbers |
| The AI gets a sum wrong or makes up an amount | Code works out every amount. A model never does the sums |
| The AI says a wrong answer is right | Code must also find the right amounts in the right places. We [pretended that it agreed with every wrong answer](docs/EVIDENCE.md), and none opened the button |
| An answer in Tamil or Bengali is put into English wrongly | Code checks that every amount and every "not" is still there, and Prism that the meaning is the same. If not, Yaani asks again |
| Yaani mishears, or a Sarvam call fails | It asks again or offers typing. It never makes up a result |
| Someone unlocks the button in their browser | The website's server checks a one-time pass. Fake and reused passes are refused |

Try these too:

- **Give a wrong answer.** The next question has different numbers, so repeating an answer doesn't work.
- **Interrupt it.** Tap the helper and ask "why?". It answers from the terms, then carries on from the same sentence.
- **Check its numbers.** Code works out every one. A model never does the sums, and every claim shows the exact line it came from.

The helper is one page of the agreement. It folds into a paper plane to reach a line, then rolls itself into a marker to highlight it.

## Built with Sarvam

<a href="https://www.sarvam.ai"><picture><source media="(prefers-color-scheme: dark)" srcset="https://assets.sarvam.ai/assets/brand/logos/sarvam-wordmark-white.svg"><img src="https://assets.sarvam.ai/assets/brand/logos/sarvam-wordmark-black.svg" width="190" alt="Sarvam"></picture></a>

[**Follow a voice answer from the fee line to the decision →**](https://yaani.angarkar.tech/sarvam) Compare a guess and a clear reply in English, Hindi or Marathi. Listen to the saved reactions or use **Check this recording live** to send the selected sample through the loan again. You can compare what Saaras just heard with the original script, without using a microphone.

[Compare the three guide tracks](https://yaani.angarkar.tech/sarvam#more) at the same moment. Hear the corrected second example, see why a dub was rejected, then try the [document reader with a fictional loan](https://yaani.angarkar.tech/read?sample=1).

The table names twelve products and models. The event groups Mayura and Sarvam Translate under one choice, giving eleven product categories. Some run in the live loan. Others support document reading, practice, testing or production of the guide.

<picture>
  <source media="(prefers-color-scheme: dark) and (min-width: 601px)" srcset="assets/readme/sarvam-wide-dark.svg">
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/sarvam-phone-dark.svg">
  <source media="(max-width: 600px)" srcset="assets/readme/sarvam-phone-light.svg">
  <img src="assets/readme/sarvam-wide-light.svg" width="100%" alt="When you answer: Bulbul asks the question aloud. Saaras writes down what you say. Sarvam Prism judges whether your own words show that you understood. When you bring the paper: Document AI reads the photo. Sarvam 105B finds the lines that cost you money. Dictate tidies what the seller promised, and Token Factory asks a second reader. Mayura and Sarvam Translate put summaries into 11 more languages. When you practise: Voice Agents plays a pushy loan agent in a one-minute call. Behind the scenes: A Cowork agent makes up answers to trick our questions. Content Studio dubs our guide into Hindi. Yaani’s code checks every number.">
</picture>

| Product | Its job in Yaani | See it | Code |
|---|---|---|---|
| **Saaras** | Turns your spoken answers and questions into text | [Sample loan](https://yaani.angarkar.tech/demo/loan) | [service.ts](apps/yaani/lib/service.ts) |
| **Bulbul** | Reads explanations, questions and summaries aloud | [Sample loan](https://yaani.angarkar.tech/demo/loan) | [service.ts](apps/yaani/lib/service.ts) |
| **Sarvam Prism** | Judges whether your own words show that you understood, whether an explanation matches its line, and whether an answer put into English still says the same. In practice, it hears which hidden cost you asked about | [Sample loan](https://yaani.angarkar.tech/demo/loan) · [/practice](https://yaani.angarkar.tech/practice) | [engine.ts](apps/yaani/lib/engine.ts), [practice-read.ts](apps/yaani/lib/practice-read.ts) |
| **Sarvam 105B** | Picks the lines that cost money, and answers "why?" from the terms. In eight languages, it puts your answer into English for our code to grade | [/read](https://yaani.angarkar.tech/read) | [summary.ts](apps/yaani/lib/summary.ts), [in-english.ts](apps/yaani/lib/in-english.ts) |
| **Document AI** | Reads terms from a photo or a scan | [Try a fictional scan](https://yaani.angarkar.tech/read?sample=scan) · [What we checked](docs/READER-CHECK.md) | [paper.ts](apps/yaani/lib/paper.ts) |
| **Dictate** | Tidies a longer spoken account of what the seller promised | [/compare](https://yaani.angarkar.tech/compare) | [compare.ts](apps/yaani/lib/compare.ts) |
| **Token Factory** | Runs Gemma as a second reader before Yaani says that a promise isn't in the paper | [/compare](https://yaani.angarkar.tech/compare) | [compare.ts](apps/yaani/lib/compare.ts) |
| **Mayura** | First choice for prose without digits in Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu. Can supply a second translation of a numeric line. | [/read](https://yaani.angarkar.tech/read) | [summary-more.ts](apps/yaani/lib/summary-more.ts) |
| **Sarvam Translate** | Translates into Assamese, Maithili and Urdu. Also handles amounts and other figures first in the eight languages above. | [/read](https://yaani.angarkar.tech/read) | [summary-more.ts](apps/yaani/lib/summary-more.ts) |
| **Voice Agents** | Plays a pushy loan agent in a one-minute call. Prism and our code work out which questions you asked | [/practice](https://yaani.angarkar.tech/practice) | [practice-service.ts](apps/yaani/lib/practice-service.ts) |
| **Cowork** | One of its agents makes up answers to get past a question without understanding it, and Yaani grades them. Cowork also [drafted four typed offers](cowork/README.md) to practise on | [Portal](https://yaani.angarkar.tech/portal), “Try to trick it” | [examiner.ts](apps/yaani/lib/examiner.ts), [agents.ts](apps/yaani/lib/agents.ts) |
| **Content Studio** | Dubbed the [English guide](https://yaani.angarkar.tech/guide-en.mp4) into Hindi. We [checked the amounts](dubbing/README.md) and used Bulbul to replace one Hindi line and the entire Marathi track | [Play the Hindi dub (40s)](https://yaani.angarkar.tech/guide-hi.mp4) | [dub-guide.mjs](scripts/dub-guide.mjs) |

**When each one runs.** The first ten run when a visitor uses them. Cowork's agent runs when a business presses “Try to trick it”, on [Managed Agents](https://docs.sarvam.ai/managed-agents/overview), the service behind Cowork. Content Studio ran once, when we made the guide.

**How we call them.** The first nine go through [sarvam.ts](apps/yaani/lib/sarvam.ts), on our server. If a call fails, Yaani says so and offers typing. It never makes up a result.

To stay inside our credits, the live site allows five Voice Agents calls in all. We've had one real Hindi call so far.

### Six of them on one question

"They told me there was no fee." Is that what the paper says? On [/compare](https://yaani.angarkar.tech/compare):

1. **Dictate** tidies what you say you were promised.
2. **Document AI** reads the photo of the paper.
3. **Sarvam 105B** finds the line about each promise.
4. **Sarvam Prism** scores whether the line really agrees.
5. **Token Factory** asks a second reader before Yaani says a promise isn't there.
6. **Bulbul** reads the result aloud.

Yaani's code compares every amount.

You can also ask your own questions there, such as "how many years do I pay, and what do I get?" The character explains the paper aloud by itself. Stop it at any word, ask something, and it carries on from there. For a policy with a clear schedule, our code adds up what you pay and what comes back. Ask "when will I start getting money?" and say the date the policy started: code works out the date of the first money, the last payment and the end. It also works out what you will have paid after 5 years, and what you lose if you leave early. If the policy can add a bonus, tell Yaani the rate you were promised: it adds the bonus up and shows how much of the total is fixed and how much isn't guaranteed. For a loan, it works out when your last instalment is, what you pay back in all, what the loan costs you and how much is left to pay. If they told you "only 8 years" and your schedule says 12, it says so, with what the extra years cost. Then Yaani asks you for the total, and "I understood" doesn't count as an answer.

## 14 languages, 11 of them spoken

[**Hear one scanned loan clause in 10 languages →**](https://yaani.angarkar.tech/benchmarks#languages) Compare 13 saved explanations with the original early closure clause. See why the Tamil example was withheld. Listen without a microphone or a live model call. [Inspect the scan and language check](docs/READER-CHECK.md#checking-one-clause-across-languages).

| Language | Check: answer aloud or type | Page summary | Read aloud |
|---|---|---|---|
| Hindi, Marathi, English | Yes | Yes | Yes |
| Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil, Telugu | Yes, on the [sample loan](https://yaani.angarkar.tech/demo/loan) | Yes | Yes |
| Assamese, Maithili, Urdu | Not yet | Yes | Not yet: Sarvam has no voice for them |

The check has to judge what you mean, so each language needs its own testing first. In the eight newer ones, code reads an amount or a plain sentence by itself. Sarvam 105B puts any other answer into English, and code and Prism check that nothing was lost before it is graded.

We then [tried 513 new answers](docs/EVIDENCE.md#eight-more-languages) in those eight languages. No wrong one opened the button, but 98 of the 163 right ones were asked about again. We're still teaching it more everyday words.

The welcome, the menu, the top of the homepage, the [page that explains your paper](https://yaani.angarkar.tech/read) and the “Ask in your language” box come in all 14. The other pages are in Hindi, Marathi and English, and the homepage says so.

## Everything you can do

| When | What | Where |
|---|---|---|
| **Any time** | Ask about loans, papers or scams in your own language, by voice, picture or typing. The answer comes back in the language you used | The blue tab at the top of every main page |
| **Before you sign** | Ask your own questions about a paper, and compare what a seller said with what it says. Yaani explains it aloud and asks you the total back | [/compare](https://yaani.angarkar.tech/compare) |
| | Paste terms or add a photo, and hear what could cost you, in English or 13 Indian languages | [/read](https://yaani.angarkar.tech/read) |
| | See which of two loan offers costs less | [/offers](https://yaani.angarkar.tech/offers) |
| | Preview your own recording, then opt in to a one-time AI reminder of the fictional ₹3,600 fee in English, Hindi or Marathi. Yaani checks the spoken amount before playback. | [/demo/reminder](https://yaani.angarkar.tech/demo/reminder) |
| | Practise with a pushy, made-up agent: a loan app, a gold loan, a phone on EMI, or your own offer | [/practice](https://yaani.angarkar.tech/practice) |
| | Ask questions about rent, insurance, gym or card terms | [/lens](https://yaani.angarkar.tech/lens) |
| **After you sign** | See what a loan really costs, with a letter to send | [/loan](https://yaani.angarkar.tech/loan) |
| | Count the days left to cancel | [/cancel](https://yaani.angarkar.tech/cancel) |
| | Keep money records in your own browser | [/savings](https://yaani.angarkar.tech/savings) |
| **With family** | Open a ready-made WhatsApp message with what you found. You choose who gets it | The result on `/compare`, `/offers`, `/loan` and `/cancel` |
| **For websites** | Add the check to your own terms | [/portal](https://yaani.angarkar.tech/portal), [/docs](https://yaani.angarkar.tech/docs) |
| | Let an AI agent try to trick your questions, and see which ones customers find hard | [/portal](https://yaani.angarkar.tech/portal) |
| | Try it inside a [long agreement](https://yaani.angarkar.tech/demo/agreement) or a [gym plan](https://yaani.angarkar.tech/demo/gym) | |
| | Add a summary to any page | [Sample](https://yaani.angarkar.tech/sample), [Chrome extension](docs/DEVELOPERS.md#use-it-on-any-other-site) |

### Try the checks behind the film

| Try it | What to look for |
| --- | --- |
| [Use the embedded loan](https://yaani.angarkar.tech/demo/loan) | Speak or type. See the fee line, then apply it to a bill. [Watch a scripted run](https://yaani.angarkar.tech/film/embed) if you prefer. |
| [Compare two offers](https://yaani.angarkar.tech/offers?sample=1) | Check what lands in the bank and what each offer costs over its full term. |
| [Hear two synthetic replies](https://yaani.angarkar.tech/listen) | Decide which answer is a guess. [Follow the Sarvam calls](https://yaani.angarkar.tech/sarvam) and [inspect the evaluation](https://yaani.angarkar.tech/benchmarks). |

<details>
<summary><b>See more pictures</b></summary>

Every company in these pictures is made up.

| The site in your language |
|---|
| ![Four phone screens: picking one of 14 languages, the first check passed in Tamil, the homepage in Urdu from right to left, and the page that explains a paper in Bengali.](assets/screenshots/languages.webp) |

| Ask in your language |
|---|
| ![Three phone screens: the small blue tab at the top of the homepage, the ask box in Hindi with a microphone and six pictures, and an answer in Tamil.](assets/screenshots/ask.webp) |

| Practise with a pushy agent |
|---|
| ![Three phone screens. The agent offers an approved ₹80,000 loan while three costs stay hidden. Asked “so what will I actually see in my bank?”, it admits ₹76,400. The result shows two costs found, and one question that only came close, beside the line of the paper.](assets/screenshots/practice-offers.webp) |

| Inside a long agreement, in Hindi | What a gym really costs |
|---|---|
| ![A long loan agreement beside Yaani's check in Hindi. After a wrong answer, Yaani's paper helper has circled the Rs. 3,600 fee and the Rs. 76,400 that arrives, and stands beside the sum.](assets/screenshots/agreement.webp) | ![The gym sample. The guess of ₹18,000 is struck out and ₹19,000 shown, with the sum written beside the terms.](assets/screenshots/gym.webp) |

| What you agreed to, in one place | A real practice call in Hindi |
|---|---|
| ![The end of the check in Hindi, listing the amounts that matter, with the helper cheering.](assets/screenshots/result.webp) | ![The practice call with 23 seconds left. Asked in Hindi whether a fee is cut and how much reaches the bank, the made-up agent answers ₹3,600 and ₹76,400, and pushes for a yes each time.](assets/screenshots/practice-call.webp) |

| The developer portal | A summary of any page |
|---|---|
| ![The portal. The terms are on the left with clauses highlighted, and each question waits for approval on the right.](assets/screenshots/portal.webp) | ![The summary panel in Hindi beside the terms of a music plan. The helper stands under the marked line that says ₹149 is charged every month.](assets/screenshots/summary.webp) |

| An agent tries to trick a question | Which questions customers find hard |
|---|---|
| <img src="assets/screenshots/trick-it.webp" width="360" alt="The portal after pressing Try to trick it. Eight tricks were tried and none got through, such as “My friend said it is seven hundred”, which was asked again. Four of four right answers opened the button."> | <img src="assets/screenshots/customer-results.webp" width="360" alt="How customers did, with five made-up checks: for each question, how many answered at the first try, after another try, or needed a person."> |

| On a phone, in Hindi | On a phone, in Marathi |
|---|---|
| <img src="assets/screenshots/phone-hindi.webp" width="300" alt="The loan check on a phone in Hindi, with the helper beside the sum and the amount that arrives circled."> | <img src="assets/screenshots/phone-marathi.webp" width="300" alt="The loan check on a phone in Marathi, with the helper beside the sum 80,000 − 3,600 = 76,400."> |

</details>

## What we measured

**Does the button open only for someone who understood?**

<!-- results: written by npm run evidence -->
| Check | Result |
| --- | --- |
| Answers that shouldn't open the button: wrong amounts, guesses, “yes, I understood” | **0 of 3,859** opened it |
| Right answers, in English, Hindi and Marathi | 2,094 of 2,192 opened it at once. The others are asked again, and none is told that it's wrong |
| New answers that a Sarvam agent made up to trick it | 1 of 120 tricks worked before our fixes, and **0 of 320** after them |
| New right answers from that agent, in words Yaani had never seen | 16 of 60, then 29 of 56, then 34 of 52, then **31 of 52** opened it at once. Each round brings words Yaani didn't know, and we taught it many of them afterwards. Most of the others are asked again. This is what we most want to improve |
| New answers in Hinglish, written by Sarvam models and graded once | **0 of 323** wrong, unsure or empty ones opened it. **145 of 219** right ones opened it at once, up from 91 with the code of the day before. The others are asked again |
| New answers in eight more languages, written by a Sarvam model and graded once | **0 of 342** wrong, unsure or empty ones opened it. 20 of 54, then 26 of 57, then **19 of 52** right ones opened it at once. After each round we taught Yaani wording it had missed |
| New questions to the practice agent, written by Sarvam models and read once | **311 of 327** that ask about a hidden cost were heard, up from 243 without Prism. In **8 of 540** lines Yaani also counted a question that nobody asked, down from 23 |
| Answers said aloud by computer voices and heard by Saaras | 34 of 36 right ones opened it at once, then **36 of 36** after we taught Yaani the misheard words. **0 of 18** mistakes and empty answers did |
<!-- end of results -->

Code writes this table, and a test fails when it stops being true. [See every failure, and what we haven't measured yet](docs/EVIDENCE.md).

[**Judge two spoken replies yourself →**](https://yaani.angarkar.tech/listen) Listen or read in English, Hindi or Marathi. Compare your choice with two saved runs on the same synthetic voices. The last pair includes a correct answer Yaani missed.

**How well does it handle new wording?** This is our weakest part. No wrong or uncertain answer got through in these tests, but many right ones are still asked to say it again.

| Test | Right answers accepted | Others accepted |
|---|---|---|
| [153 synthetic recordings](docs/LOAN-AUDIO.md), replayed after we taught it their words | 55 of 62, up from 14 | **0 of 91** |
| The remaining recordings, on the live site | 6 of 8 | **0 of 15** |
| Typed answers it had never seen, first set | 25 of 41, then 41 of 41 after we taught it the misses | **0 of 35** both times |
| [Typed answers it had never seen](tests/new-wording.jsonl), second and larger set | 106 of 250 on the first run, then 179 of 250 after checking fee deductions, mixed-language replies and per-instalment totals | **0 of 163** both times |

An AI wrote all of these answers. We still need uncoached speakers on real phones.

**Everything else**

| Check | Result |
|---|---|
| Automated tests, run before every deploy | More than 4,500 pass |
| Quotes from ten public pages, first run on 25 December | 38 of 39 matched the page word for word. Code drops any quote that doesn't match |
| Questions asked by interrupting the helper | About 175 real Sarvam questions across three languages |
| Fake or reused passes on the live site | Refused |

[Try the voluntary loan study](https://yaani.angarkar.tech/impact) to compare your own answers on two fictional examples. [Study protocol](docs/STUDY.md) · [Phone test checklist](docs/PHONE-QA.md). We have no measured participant outcomes yet.

### Check it yourself

[Public evidence (JSON)](https://yaani.angarkar.tech/evidence.json) · [Plain-text guide](https://yaani.angarkar.tech/llms.txt) · [Results and limitations](https://yaani.angarkar.tech/benchmarks) · [Sarvam walkthrough](https://yaani.angarkar.tech/sarvam)

Run `python3 scripts/check-discovery.py` to check the public links, loan arithmetic and evidence without JavaScript, API keys or a personal document. After installing dependencies, run `npm test -- apps/yaani/test/loan-replay.test.ts tests/new-wording.test.ts` to replay the typed checks. The audio results are saved experiments. Neither test measures how much money people saved.

## What it can't do yet

- Nobody has tested it on a real phone's microphone, or with a wide range of real voices. Spoken passes so far used computer voices.
- The check works in 11 languages on the sample loan, and in Hindi, Marathi and English everywhere else. The eight newer ones ask about right answers again more often. Assamese, Maithili and Urdu have summaries, the “Ask in your language” box and the site's first pages.
- The Hindi, Marathi and newer languages still need a fluent speaker's review.
- No company uses it yet. Every number on this page comes from our own tests.
- A pass is evidence that someone understood. It isn't legal proof, and Yaani never tells you whether to sign.

[What works and what has been tried, part by part](docs/STATUS.md)

## Add it to a website

```html
<script src="https://yaani.angarkar.tech/v1.js" async defer></script>

<form action="/apply" method="post">
  <div class="yaani" data-sitekey="YOUR_SITE_KEY"></div>
  <button type="submit">Agree</button>
</form>
```

Get a site key in the [portal](https://yaani.angarkar.tech/portal). Your server must check the one-time pass before it accepts anything, because a locked button alone isn't protection. [The developer guide](docs/DEVELOPERS.md) shows how.

**No integration?** [Try the Chrome extension’s self-check](https://yaani.angarkar.tech/extension) without installing anything. On supported web pages, click Yaani or select text and right-click **Explain with Yaani**. The panel can ask which clause applies when it finds two distinct supported terms in English, Hindi or Marathi. This is personal practice. Only an integrated site can require a verified check before Agree. Avoid private pages. Requested text goes to Yaani and Sarvam.

## Run it yourself

Needs Node 24. Copy `.env.example` to `.env` and add a Sarvam API key. Without a key, typing still works and speaking does not.

```bash
npm install
npm test
npm run dev -w @yaani/web   # http://localhost:3000
```

**More to read:** [Developer guide](docs/DEVELOPERS.md) · [What works](docs/STATUS.md) · [Reproduce the walkthrough](docs/SUBMISSION.md) · [Requirements](docs/BRD.md) · [Specification](docs/SPEC.md)

Built for the **Save More Money** track of the Sarvam Year-End Hackathon, 25–30 December 2026. "Yaani" means "in other words".

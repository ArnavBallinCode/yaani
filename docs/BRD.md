# Yaani business requirements

Final version, 22 December 2026. This describes what we will build. Nothing in it is live yet.

[SPEC.md](SPEC.md) holds the technical detail: exact terms, scripts, grading rules and API.

## 1. Summary

People agree to terms they do not understand, and it costs them money. Yaani explains those terms aloud in the person's own language, then checks that they understood, at the moment they are about to agree. A website adds it with one script tag. If a website doesn't, a person can bring Yaani themselves with a browser extension.

> Turnstile checks that you're human. Yaani checks that you understood.

Yaani means "in other words". It is built for the **Save More Money** track of the [Sarvam Year-End Hackathon](https://sarvam-year-end-hackathon.vercel.app/), 25–30 December 2026.

## 2. Problem

A loan is advertised as ₹80,000. A ₹3,600 fee is deducted first, so ₹76,400 reaches the bank. The document says so, in dense English. Someone who needs exactly ₹80,000 finds out after signing.

"I agree" does not show that a person understood. The website cannot tell, and the person has no easy way to find out.

**How Yaani saves money:** it shows the real cost before the person commits, while they can still walk away.

## 3. Evidence

| Finding | Source |
|---|---|
| NBFC lenders must write the Key Facts Statement in a language the borrower understands, explain it, and obtain acknowledgement that they understood it. Fees missing from it cannot be charged without explicit consent. | [RBI NBFC Responsible Business Conduct Directions, 2025](https://rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12942), paragraph 29, version updated 1 July 2026 |
| The same duties were set for banks and NBFCs in 2024. | [RBI circular RBI/2024-25/18](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12663&Mode=0), 15 April 2024, paragraphs 4 and 8 |
| From 1 January 2027, commercial banks must seek feedback within 30 days of selling a financial product, to ensure customers understood its features and risks. Sale documents must also be available in the region's language or one the customer understands. | [RBI/2026-27/115](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13485&Mode=0), 15 June 2026, paragraphs 85Y and 85R |
| In a randomised experiment with 293 parents, 97.3% of those below the comprehension threshold still consented when nothing stopped them. | [Consent without Comprehension](https://github.com/masonmq/Consent_without_Comprehension), project README |

**What this does not prove.** The rules show a need to confirm understanding. They do not require a tool like Yaani, and using it does not make a company compliant. We have found no company asking for this product. Reread the RBI pages before quoting them in the demo or video.

## 4. Who it is for

**Main user: Ravi (fictional), a first-time borrower.** He speaks Hindi, reads some English and is about to tap "I agree" on his phone. He needs to know what will reach him, what he will repay, and what a mistake costs.

**Second user: the website owner.** They want customers who understood, and a result their server can check. We expect fewer disputes and refunds, but have not tested that.

**Third user (P1): anyone facing long terms on a laptop.** They want the parts that matter, in their own language, on a site that has never heard of Yaani.

When they conflict, the person agreeing comes first. Website owners cannot hide a fee or edit a point.

## 5. How it works, end to end

### 5.1 What Ravi sees and hears

| Step | On screen and aloud | Ravi | What Yaani decides |
|---|---|---|---|
| 1. Arrive | "Udaan Sample Finance": ₹80,000 over 18 months. Agree is locked. "Before you agree, take a minute with Yaani." | Taps the widget | Starts a session |
| 2. Language | Hindi, English or Marathi (P1). A note says audio goes to Sarvam for processing. | Taps Hindi | Audio is unlocked on the phone |
| 3. Guess | "How much do you think will reach your bank account?" | "अस्सी हज़ार" (80,000) | Records the guess. Any answer moves on. |
| 4. Reveal | "Actually, ₹76,400 will reach you. A ₹3,600 fee is cut before the money is sent." The fee line is highlighted. | Listens | Shows the exact line it came from |
| 5. Explain | ₹94,644 to repay in total. ₹500 for each missed instalment. ₹4 on every ₹100 still owed for closing early. | Listens, or replays | Highlights each line as it is spoken |
| 6. Check 1 | "Say you need the full ₹80,000 for a course fee. Will the money from this loan cover it?" | "नहीं" (no) | Right, but a bare "no" could be luck |
| 7. Follow-up | "How much will be short?" | "3,600" | Correct |
| 8. Check 2 | "Suppose you miss two instalments. How much extra will you pay in charges?" | "500" | Wrong: that is the charge for one |
| 9. Help | "That's the charge for one. Two missed instalments cost ₹1,000 extra." Then a new question: "What if you miss three?" | "1,500" | Correct |
| 10. Result | "You expected ₹3,600 more than you'll get. Now you know before signing." Amounts received and repaid, the ₹18,244 total cost, and links to each line. | Chooses | Agree unlocks |

At the end Ravi can choose **Agree**, **I need to think** or **Talk to a person**. All three look equally important. Yaani never says whether to take the loan.

### 5.2 What happens behind one spoken answer

1. The phone records up to 25 seconds and sends the audio to Yaani's server.
2. Saaras turns it into text in the original language and, at the same time, into English.
3. Ravi sees "I heard: ...", so he can correct a mishearing.
4. Code reads the rupee amounts from both texts and compares them with the true value.
5. Where meaning matters, Prism judges the English text and returns a probability.
6. Code combines the evidence into one verdict. If the two texts disagree or the probability is low, Yaani asks again.
7. The reply plays from audio prepared in advance, so it starts quickly.

Typed answers skip steps 1 to 3 and follow the same rules.

**A model never calculates or supplies a rupee figure.** Every number comes from the terms or from a formula in code.

### 5.3 What the website gets

```mermaid
sequenceDiagram
    participant R as Ravi
    participant S as Loan site
    participant Y as Yaani
    participant A as Sarvam
    R->>S: Opens the loan page
    S->>Y: Script tag loads the widget
    R->>Y: Guesses, listens, answers
    Y->>A: Audio and text to judge
    A-->>Y: Text and probabilities
    Y-->>R: Verdict and explanation
    Y-->>S: One-time token after a pass
    R->>S: Taps Agree
    S->>Y: Server sends token and secret
    Y-->>S: Success or failure
    S-->>R: Accepts, or asks him to redo the check
```

1. The owner adds one script tag and one `div` to their form, and one check on their server.
2. After a pass, the widget puts a token in the form. It is random, works once and expires in 5 minutes.
3. When Ravi taps Agree, the site's server asks Yaani whether the token is real.
4. The site rejects a missing, fake, reused or expired token. Unlocking the button in the browser is not enough.

If the terms change, old tokens stop working.

### 5.4 The second site

The same script tag runs on "Dumroo Sample Fitness", a fictional gym on a different domain.

- **Guess:** "It's ₹1,500 a month. How much will you have paid by the end of the first year?" The truth is ₹19,000, because of the ₹1,000 joining fee.
- **Check:** "Suppose you stop after 3 months and cancel. Do you pay anything more?" Yes, ₹6,750: half of the remaining nine months.

This shows that Yaani is not tied to loans or to one website.

### 5.5 When things go wrong

| Situation | What the person gets |
|---|---|
| No microphone, or permission denied | Typing, with one line of explanation |
| Unclear audio | "I couldn't hear that clearly. Try again, or type it." Not counted as wrong. |
| "Yes, I understood" | A request for their own words. Never a pass. |
| "I don't know" | Another explanation, without a wrong mark |
| Wrong twice on one point | The answer with its line, and an offer of human help. Agree stays locked. |
| Sarvam is down or the daily budget is used | An honest notice. Prepared audio and typing continue, and code grades typed amounts. |

### 5.6 The browser extension (P1)

Most websites will not have Yaani installed. The extension lets a person bring it to any page with terms, without waiting for the website.

1. The person opens a page with terms and clicks the Yaani icon. Yaani reads that page only then.
2. A side panel opens. They choose a language and one of two options.

| Option | What it does | Good for |
|---|---|---|
| **Quick summary** | Speaks up to five terms that could cost them money or make it hard to leave, each with its line highlighted on the page | "Just tell me what matters" |
| **Check I understood** | Does the same, then asks one or two questions and explains again if needed | Before agreeing to something that costs money |

Yaani looks for fees, automatic renewal, cancellation charges, refunds, lock-ins and penalties. Code drops any point whose quote is not on the page, or whose numbers it cannot confirm.

- A quick summary never counts as understanding, and never unlocks a website's Agree button.
- The person can switch from a summary to a check at any time.
- It can miss things, and the panel says so. It gives no legal or financial advice.
- Chrome on phones does not support extensions. Phone users can paste the text on Yaani's website and get the same two options.

We build it only after P0 works. We remove it from the submission if more than two of ten real pages give a misleading point.

## 6. Scope

| Priority | Included |
|---|---|
| P0 | Loan flow by voice and typing, in Hindi and English, with source highlighting and a result screen |
| P0 | The same widget on the gym site, with server-side verification on both |
| P1 | Browser extension for Chrome, with **Quick summary** and **Check I understood** |
| P1 | The same two options for pasted text on Yaani's website |
| P1 | Marathi in the loan flow, gym check and extension, checked by a native speaker |
| P1 | Developer portal: a business adds its terms by PDF, text file or pasting, picks clauses, approves the questions and gets a site key. Added on 23 December, because without it only the two samples could use the check |
| P2 | QR or link version, insurance sample |

**Out of scope:** analytics for companies, accounts with email or passwords, teams, billing, mobile app, financial or legal advice, identity checks.

No new features are added to this list during the build. If time runs short, cut the P2 items first, then the receipt page, then the extension. Never cut typing, tests or the second site.

## 7. Requirements

| ID | Requirement | Accepted when |
|---|---|---|
| R1 | Ask for a guess before explaining | The guess is recorded and any answer moves on |
| R2 | Show the real amount and where it is written | Guessing ₹80,000 shows ₹76,400 with the fee line highlighted |
| R3 | Explain costs aloud in plain language | Total, late charge and early closure are spoken with captions in Hindi and English |
| R4 | Check understanding with real-life questions | A correct answer with an amount or reason passes. A bare yes or no does not. |
| R5 | Never accept agreement as understanding | "Haan, samajh gaya" does not pass |
| R6 | Help after a wrong answer | Only that point is explained again. A second miss offers human help. |
| R7 | Work without a microphone | The whole flow can be finished by typing |
| R8 | Give the website a result it can verify | Missing, fake, expired and reused tokens are rejected by the site's server |
| R9 | Install with one script tag | Both sample sites use the same embed line on separate origins |
| R10 | Fail honestly | With Sarvam off, the person is told, typing works and nothing passes falsely |
| R11 | Stay neutral | The three final choices have equal weight, and no advice is given |
| R12 | Protect privacy | Section 9 holds in the running product |
| R13 | Work on ordinary phones | The flow works at 360 px wide on Android Chrome and iPhone Safari |
| R14 | Work for everyone | The flow works with a keyboard and a screen reader, with captions for all speech |
| R15 | Bring Yaani to any page (P1) | On a page without Yaani, one click opens the panel, and both options work in Hindi and English |
| R16 | Keep a summary separate from a check (P1) | A quick summary never produces a pass or a token |
| R17 | Read only what the person asks for (P1) | The extension reads a page only after a click, and never in the background |
| R18 | Work in Marathi (P1) | A Marathi speaker can finish the loan flow by voice or typing, and a native speaker has approved every line |

## 8. Goals and measures

| Goal | Measure | Target |
|---|---|---|
| People see the real cost before agreeing | Testers who explain the received amount correctly after Yaani, compared with their first guess | Report the real numbers from 5–10 people |
| Misunderstanding never passes | Wrong answers passed, from at least 60 labelled answers | 0 |
| It is quick | Time to finish the loan flow | Under 90 seconds |
| It feels responsive | Reply after the person stops speaking | Under 3 seconds |
| Nobody is trapped | Testers who finish by typing alone, or reach human help | All who need it |
| It works on other websites | Sites on separate origins using the same embed line | 2 |

Results come from a small informal test and will be described that way.

## 9. Privacy

| Data | What happens to it |
|---|---|
| Audio | Sent to Sarvam for processing. Not stored on our server. |
| Transcripts and result | Deleted after 7 days, or sooner from the receipt page |
| Page or pasted text (P1) | Sent only after a click. Deleted within 24 hours. The panel warns people not to use it on pages showing personal details. |
| Names, phone numbers, addresses, ID numbers | Never collected |

We check Sarvam's own retention terms before saying anything about how long it keeps data. A result is "evidence of understanding", never legal proof.

## 10. What it is built with

| Part | Choice |
|---|---|
| Hearing | Sarvam Saaras v4 |
| Speaking | Sarvam Bulbul v4 Flash |
| Judging meaning | Sarvam Prism |
| Typed answers to English | Sarvam Translate |
| Finding terms on a page | Sarvam 105B |
| App and API | Next.js and TypeScript on Netlify, with Netlify Blobs |
| Address | `yaani.angarkar.tech` on Netlify. `angarkar.tech/yaani` redirects there. |
| Sample sites | Pages at `/demo/loan` and `/demo/gym`, with earlier copies on separate `netlify.app` addresses |

**Estimated cost: under ₹1 for each voice session, before GST.** This assumes five answers of ten seconds, each sent to Saaras twice at [₹0.49 a minute](https://docs.sarvam.ai/api/getting-started/pricing). That is about ₹0.82, and Prism adds about a paisa. Fixed lines are prepared once, so they cost nothing per session. This is a calculation, not a measurement. A daily spending cap protects the free ₹100 credit.

**A summary of a new page costs more: roughly ₹3 to ₹4, before GST.** Its text is new, so nothing is prepared in advance. This assumes 750 characters translated and spoken at ₹2 per 1,000 each, plus about ₹0.30 for Sarvam 105B. We keep the result for a page that has already been read, and limit how many each visitor can request.

## 11. Delivery

| Date | Result by the end of the day |
|---|---|
| 22–24 Dec | Scaffold, spec and this document. Accounts, API key and organiser questions. |
| 25 Dec | Speak an amount on a plain page and get the right verdict |
| 26 Dec | A stranger can finish the loan flow on a phone |
| 27 Dec | The same embed line works on both sites, and bad tokens fail |
| 28 Dec | Tested with 5–10 people. Extension only if P0 is solid. Feature freeze. |
| 29 Dec | README with real results, 90-second video, submission |

Work lands in small pull requests, listed in the spec.

**Done means** R1 to R14 are accepted, R15 to R17 too if the extension ships, and R18 if Marathi ships, the live link works in a private window without a login, no key is in the repo or browser, and the repo, README, link and video are submitted.

## 12. Constraints

- The event asks for at least one Sarvam product and one main track. It checks a public repo.
- The event page gives 30 December as the closing date without a time, so we submit on 29 December.
- Sample companies are fictional and labelled as fictional.
- Outside code is used only under its licence or with its owner's permission.

## 13. Risks

| Risk | Response |
|---|---|
| Someone who misunderstood passes | Code grades every amount. Unclear answers are asked again. The release bar is zero. |
| Spoken Hindi amounts are misheard | Test 20 spoken amounts on the first day. Show what was heard. Offer typing. |
| It looks like other voice consent tools | Use our own sample data and design, and lead with what differs: guess first, any website, verified result |
| Websites see it as an extra step | Keep it under 90 seconds. Do not claim a business benefit we have not measured. |
| Sarvam is unavailable or credits run out | Prepared audio, typed amounts and a daily spending cap |
| A host site blocks the microphone | Typing always works. Document the settings a site needs. |
| The extension gives wrong points on real pages | Test ten pages, and remove it if more than two mislead |
| Chrome Web Store review takes too long | Review usually takes a few days and can take weeks. Judges can load it from the repo, and the video shows it. We do not promise a store listing. |
| Extra features weaken the main flow | The extension starts only after both sample sites work |
| A draft Hindi or Marathi line is wrong or unnatural | A fluent speaker reviews every line before use |
| Spoken Marathi amounts are misread | Test Marathi amounts and answers separately. Ship Marathi only if no wrong answer passes. |

## 14. Assumptions to test

1. Most people guess the full loan amount. Ask five people before building. If most get it right, choose a harder example.
2. A guess makes the explanation more memorable. We believe this and have not measured it.
3. People will speak to a web page when about to sign. Record how many choose typing.

## 15. Decisions made

| Decision | Why |
|---|---|
| Sample loan of ₹80,000 with a ₹3,600 fee | A clear gap between the advertised and received amounts, with figures of our own |
| Check 2 asks about two missed instalments | The answer is never spoken, so it cannot be repeated back |
| Next.js, not FastAPI | Sarvam runs the models, and the widget must be JavaScript |
| An extension with two options | People can use Yaani on sites that have not installed it, and both options share one engine |
| A subdomain, not a path | GitHub Pages serves `angarkar.tech` and cannot forward a path to an app |

**Still open:** whether the organisers allow earlier or reused code, a licence for this repo, and whether the name "Yaani" is free to use.

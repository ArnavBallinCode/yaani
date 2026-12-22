# Yaani business requirements

Status: draft for review, 22 December 2026.

Related: [SPEC.md](SPEC.md) for how it works.

## 1. Summary

People agree to terms they do not understand, and it costs them money. Yaani explains those terms aloud in the person's own language, then checks that they understood, at the moment they are about to agree. A website adds it with one script tag.

> Turnstile checks that you're human. Yaani checks that you understood.

Built for the Save More Money track of the [Sarvam Year-End Hackathon](https://sarvam-year-end-hackathon.vercel.app/), 25–30 December 2026.

## 2. Problem

A loan is advertised as ₹80,000. A ₹3,600 fee is deducted first, so ₹76,400 reaches the bank. The document says so, in dense English. Someone who needs exactly ₹80,000 finds out after signing.

"I agree" does not show that a person understood. Today the website has no way to tell, and the person has no easy way to find out.

## 3. Evidence

| Finding | Source |
|---|---|
| NBFC lenders must write the Key Facts Statement in a language the borrower understands, explain it, and obtain acknowledgement that they understood it. Fees missing from it cannot be charged without explicit consent. | [RBI NBFC Responsible Business Conduct Directions, 2025](https://rbi.org.in/Scripts/BS_ViewMasDirections.aspx?id=12942), paragraph 29, version updated 1 July 2026 |
| The same duties were set for banks and NBFCs in 2024. | [RBI circular RBI/2024-25/18](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=12663&Mode=0), 15 April 2024, paragraphs 4 and 8 |
| From 1 January 2027, commercial banks must seek feedback within 30 days of selling a financial product, to ensure customers understood its features and risks. Sale documents must also be available in the region's language or one the customer understands. | [RBI/2026-27/115](https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=13485&Mode=0), 15 June 2026, paragraphs 85Y and 85R |
| In a randomised experiment with 293 parents, 97.3% of those below the comprehension threshold still consented when nothing stopped them. | [Consent without Comprehension](https://github.com/masonmq/Consent_without_Comprehension), project README |

**What this does not prove.** The rules show a need to confirm understanding. They do not require a tool like Yaani, and using it does not make a company compliant. We have found no company asking for this product. A person should reread the RBI pages before we quote them in the demo or video.

## 4. Who it is for

**Main user: Ravi (fictional), a first-time borrower.** He speaks Hindi, reads some English and is about to tap "I agree" on his phone. He needs to know what will reach him, what he will repay, and what a mistake costs.

**Second user: the website owner.** They want customers who understood, and a result their server can check. We expect this to reduce disputes and refunds, but have not tested that.

When the two conflict, Ravi comes first. Website owners cannot hide a fee or edit a point.

## 5. Goals and measures

| Goal | Measure | Target |
|---|---|---|
| People see the real cost before agreeing | Testers who explain the received amount correctly after Yaani, compared with their first guess | Report the real numbers from 5–10 people |
| Misunderstanding never passes | Wrong answers passed in the labelled test set | 0 |
| It is quick | Time to finish the loan flow | Under 90 seconds |
| Nobody is trapped | Testers who finish by typing alone, or reach human help | All who need it |
| It works on other websites | Sites on separate origins using the same embed line | 2 |

Results come from a small informal test and will be described that way.

## 6. Scope

| Priority | Included |
|---|---|
| P0 | Loan flow by voice and typing, in Hindi and English, with source highlighting and a result screen |
| P0 | The same widget on a second fictional site, with server-side verification on both |
| P1 | A person's own PDF or pasted text |
| P1 | One more Indian language, checked by a native speaker |
| P2 | QR or link version, insurance sample |

**Out of scope:** company dashboard, user accounts, billing, public API documentation site, mobile app, financial or legal advice, identity checks.

## 7. Requirements

| ID | Requirement | Accepted when |
|---|---|---|
| R1 | Ask for a guess before explaining | The guess is recorded and any answer moves on |
| R2 | Show the real amount and where it is written | Guessing ₹80,000 shows ₹76,400 with the fee line highlighted |
| R3 | Explain costs aloud in plain language | Total, late charge and early closure are spoken with captions in Hindi and English |
| R4 | Check understanding with a real-life question | A correct, explained answer passes |
| R5 | Never accept agreement as understanding | "Haan, samajh gaya" does not pass |
| R6 | Help after a wrong answer | Only that point is explained again; a second miss offers human help |
| R7 | Work without a microphone | The whole flow can be finished by typing |
| R8 | Give the website a result it can verify | Missing, fake, expired and reused tokens are rejected by the site's server |
| R9 | Install with one script tag | Both sample sites use the same embed line on separate origins |
| R10 | Fail honestly | With Sarvam off, the person is told, typing works and nothing passes falsely |
| R11 | Stay neutral | "Agree", "I need to think" and "Talk to a person" have equal weight, and no advice is given |
| R12 | Protect privacy | No audio is stored on our server, transcripts are deleted after 7 days, and no identity data is collected |

## 8. Constraints

- The event asks for at least one Sarvam product, a public repo and one main track.
- The event page gives 30 December as the closing date without a time. We aim to submit on 29 December.
- Sample companies are fictional and labelled as fictional.
- All code, copy, data and design are our own. Libraries are used under their licences.

## 9. Risks

| Risk | Response |
|---|---|
| Someone who misunderstood passes | Code grades every amount. Unclear answers are asked again. The release bar is zero. |
| Spoken Hindi amounts are misheard | Test 20 spoken amounts on the first day. Show what was heard. Offer typing. |
| It looks like other voice consent tools | Use our own data and code, and lead with what differs: guess first, any website, verified result |
| Websites see it as an extra step | Keep it under 90 seconds. Do not claim a business benefit we have not measured. |
| Sarvam is unavailable or credits run out | Prepared audio, typed amounts and a daily spending cap |
| Uploaded documents give wrong points | Test ten documents, and remove the feature if more than two mislead |
| A draft Hindi line is wrong or unnatural | A fluent speaker reviews every line before use |

## 10. Assumptions to test

1. Most people guess the full loan amount. Ask five people before building. If most get it right, choose a harder example.
2. A guess makes the explanation more memorable. We believe this and have not measured it.
3. People will speak to a web page when about to sign. Record how many choose typing.

## 11. Decisions for the owner

1. Approve the new sample loan in the spec: ₹80,000, a ₹3,600 fee and ₹76,400 received.
2. Choose the second check question. See section 11 of [SPEC.md](SPEC.md).
3. Choose a licence for this repo. Without one, nobody else may reuse it.
4. Confirm the name "Yaani" is free enough to use.

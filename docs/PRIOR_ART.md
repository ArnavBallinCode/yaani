# Prior art and original work

Other people have built voice checks for consent and loans. This page says what we looked at, what we learned from it, and how Yaani differs.

Last checked: 22 December 2026. Our search was not exhaustive, so we do not claim to be first or only.

## What we looked at

| Project | What it does | Licence found |
|---|---|---|
| [Samjha](https://github.com/anushka11p/Samjha--Wispr-x-Scaler-Hackathon) | A lending officer's tool. The borrower hears her Key Facts Statement in her language and says it back before signing. | None |
| [KFS Vaani](https://github.com/ryanponnu007-oss/kfs-vaani) | A voice assistant for loan Key Facts Statements, with say-it-back checks and a receipt | None |
| [Haan Se Pehle](https://github.com/DhruvaKuntamukkala/haan-se-pehle) | Patients hear about their surgery and say it back before consent | None |
| [VachanaZK](https://github.com/kayalvizhij-2008-it/VachanaZK) | Voice say-it-back consent for clinical trials | None |

A public repo with no licence does not give anyone permission to reuse its code. We have not copied code, text, translations, artwork or test data from these projects.

For Samjha, we read the README, and the comments and function names in a few source files. For KFS Vaani, we read the README. For the other two, we read only the repo descriptions, apart from a text search of Haan Se Pehle for matching figures.

## The shared idea

Asking someone to explain a thing back in their own words is called teach-back. It is long established in healthcare and belongs to no single project. Yaani uses it too, and so do all four projects above.

## What we learned from Samjha

Samjha's README explains its design choices openly. These points shaped our spec:

| Idea | How Yaani uses it |
|---|---|
| "Not sure" is a good answer and should never be marked wrong | A separate `dont_know` verdict that leads to another explanation |
| People who agree with everything can pass yes/no questions | No check passes on a bare yes or no. An amount or a reason must follow. |
| Percentages are hard to follow by ear | Speak "₹4 on every ₹100 you still owe", and show the percentage on screen |
| Repeating a number just heard shows memory, not understanding | We ask for a guess before explaining, and check with a real-life situation |

## How Yaani differs

| | Existing projects above | Yaani |
|---|---|---|
| Form | Separate apps | A widget that another website adds with one script tag |
| Who starts it | In Samjha, a lending officer | The person, at the moment they are about to agree online |
| Order | Explain, then ask | Ask for a guess, show the gap, explain, then check |
| Documents | One domain each | Loan and gym terms first, then a person's own document |
| Result | A record or receipt | A single-use token that the website's server verifies |

This table reflects what we read, not a full audit of each project.

## Keeping it original

1. We write from [SPEC.md](SPEC.md), not from another project's source.
2. Sample companies, amounts, terms and scripts are our own. Our sample loan uses different figures from the examples in these projects.
3. Anything we borrow later gets a row here, with a link, in the same PR.
4. If an author gives permission to reuse code, we record the permission and licence here before using it, and keep their credit.
5. We disclose the use of AI coding tools in the README.
6. Commit dates and history stay as they happened.

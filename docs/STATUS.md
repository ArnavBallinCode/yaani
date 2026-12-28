# What works, and what has been tried

As of 28 December 2026. The short version is in the [README](../README.md).

| Part | State |
|---|---|
| Loan check: guess, reveal, explanations, two questions, agree | Live |
| Gym check | Live |
| Hindi, Marathi and English, speaking or typing | Live. The Hindi and Marathi still need a fluent speaker's review |
| The loan check in Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu, speaking or typing | Live on the sample loan. We graded 513 new typed answers once each: no wrong one opened the button, and 65 of 163 right ones opened it at once. [See them](EVIDENCE.md#eight-more-languages). Spoken answers were tried with computer voices only. Asking your own question in these languages hasn't been tried with real Sarvam calls. Every line needs a fluent speaker's review |
| One script tag for any site, with one-time passes checked by the site's server | Live |
| Answers in Hinglish, such as “Nahi bhai, only 76400 milega toh 3600 kam pad jayenge” | Works for both loan questions, typed or spoken. Our code and Sarvam Prism must agree on what each amount is. We graded 567 new typed answers once each: no wrong one opened the button, and 145 of 219 right ones opened it at once, up from 91. [See them](EVIDENCE.md#hinglish). Spoken Hinglish hasn't been measured |
| A small helper that marks the exact words while it explains, and goes back to them after a wrong answer | Live |
| The words that made an answer wrong are struck out, such as “80,000” in “the full 80,000 will come” | Live in all 11 languages of the check. Code finds them, so no model is asked |
| Developer portal: upload terms, approve questions, get a site key | Live. New lines in Hindi and Marathi need a fluent speaker's review |
| “Try to trick it” in the portal: a Sarvam agent makes up 12 answers to get past a question, and Yaani grades them | Tried on our own questions with 660 real answers in four rounds, all [published with the failures](EVIDENCE.md). One trick got through before the fixes, and none after |
| How customers did: for each published question, how many needed another try or a person. The homepage shows the same for the sample loan after 20 checks | Counts from the first finished check after this change. Tried on made-up checks only, so there are no real results yet |
| Ask your own question, typed or spoken, even in the answer box: answered from the terms with the exact line, then Yaani asks its question again | Live. Tried with real questions in English, Hindi and Marathi |
| Tap the helper to interrupt it, ask follow-ups such as "why?", then carry on from the same sentence | Live. Tried with about 175 real Sarvam questions in English, Hindi and Marathi. The new Hindi and Marathi lines need a fluent speaker's review |
| Read terms from a photo, scan or PDF, and compare what you were told with what the paper says | Screens at `/compare` and `/loan` |
| Receipt the person can keep or delete | Live |
| Summary of any page or selected text, in English, Hindi and Marathi | Live. The Hindi and Marathi need a fluent speaker's review |
| The same summary in Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu, read and spoken | Live. Bengali, Tamil and Telugu tried once with real Sarvam translations. The other five and all the voices are untried, and every new language needs a fluent speaker's review |
| The same summary in Assamese, Maithili and Urdu, to read only, because Sarvam has no voice for them | Live. Each tried once with real Sarvam translations. Each needs a fluent speaker's review |
| One script tag that adds the summary to any site | Live |
| Chrome extension for the summary | Works when loaded by hand. Not in the Chrome Web Store yet. [How to publish it](CHROME_WEB_STORE.md) |
| Compare a promise with the paper: say what you were told, add a photo or PDF, and see each promise beside its line | Tried with real Sarvam answers and computer voices. The Hindi and Marathi need a fluent speaker's review |
| On that page, Dictate tidies what you say, and a second AI model reads the paper again before Yaani says that a promise isn't in it | Live. Tried once with real Sarvam answers and a computer voice |
| For a savings policy with a clear schedule, add up what you pay and what comes back, and show how much the money grows in a year, with and without a bonus | Live. Code does every sum. The growth was worked out separately in Python for three made-up policies, and it agreed. When an amount or a date is unclear, Yaani shows no sum. The Hindi and Marathi need a fluent speaker's review |
| Pick a language on the first visit, or change it at the top of the page | 14 languages for the welcome, the menu, the top of the homepage and `/read`. The rest of the homepage, the other tools and the portal's first pages are in English, Hindi and Marathi. The portal's editor and the docs are in English. Every language needs a fluent speaker's review |
| “Ask in your language”, the small tab at the top of the main pages: speak, tap a picture or type, and the words change to the language used | 14 languages, 11 of them read aloud. A model only picks which of 17 answers fits. People see the answers we wrote, never a model's words. Tried with 30 typed questions and three computer voices through real Sarvam calls: every answer fitted. Not tried with real voices. Every language needs a fluent speaker's review |
| Practise with a made-up loan agent | Typing works with a script. Code picks the agent's line from what was just said and never uses the same push twice in a call. Sarvam Prism reads each line, and code decides which hidden costs were asked about. When Prism can't be reached, our word lists do it alone. Code joins small questions, such as the instalment and the number of months, and says “You came close” when an agent could still dodge. On 540 new lines written by Sarvam models, it heard 311 of 327 questions about a hidden cost, and in 8 lines it counted one that nobody asked. [How we tested it](EVIDENCE.md#the-practice-call). Real people may find more gaps. There are five made-up offers, and you can practise with your own loan terms by typing: code takes the figures from clear, simple lines, and leaves out any cost it can't read. The voice call opened on the public site on 26 December, with five calls in all. So far it has been tried once, before it opened: in one real Hindi call with a computer voice, the agent gave all three figures correctly and the page found all three questions. English and Marathi calls are untried. On 28 December we rewrote the voice agent's instructions so that it also answers what people say, and no call has been made with them yet. [How to set it up](PRACTICE-CALL.md). The Hindi and Marathi need a fluent speaker's review |
| Find the line that lets you cancel, count the days left and add the last safe day to a calendar | Code reads the line and counts the days. It uses the strictest count, and leaves out anything unclear. The Hindi and Marathi need a fluent speaker's review |
| Open a ready-made message in WhatsApp, from `/loan`, `/compare`, `/cancel` and `/offers` | The person picks who gets it and sends it. Checked that the link holds the whole message. Not tried on a real phone |
| Loan cost, optional practice and a downloadable report with a draft letter | Code does the sums. The Hindi and Marathi need a fluent speaker’s review |
| Check I understood on a page or pasted terms | Available when two distinct terms support a clear question in the chosen language |

**Tested on the live site:** typed passes in English, Hindi and Marathi, spoken Hindi and Marathi passes using computer voices, "yes, I understood" asked again, wrong answers sent to a person, and fake or reused passes refused.

**Tested with the same code, not on the live site:** 54 saved answers, said aloud by eight computer voices and heard by Saaras. All 36 right ones open the button today, and none of the 18 mistakes and empty answers does. [What was said and what was heard](EVIDENCE.md#said-aloud).

## Check a loan

Open `/loan` or use **Is this a loan? Check its cost** in `/compare` to reuse the paper in the same tab. Type four figures, paste terms or add a photo or PDF. Hide personal details before uploading. Yaani may send files to Sarvam to read them.

Check each suggested figure against its highlighted line and the actual bank credit. Fill in missing numbers. The quoted rate and total fees listed in the Key Facts Statement are optional and always entered by hand. You can practise with your figures, copy the letter or download a private text report with a follow-up date and status. Download before leaving the calculator. Yaani doesn't save the report, send the letter or schedule reminders.

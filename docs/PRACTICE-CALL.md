# Setting up the practice call

The page is `/practice`. Without these steps, people practise by typing, and the agent follows our script. With them, they can also talk to a voice agent that runs on Sarvam Voice Agents.

## 1. Make the agent

In [Sarvam Agents](https://indus.sarvam.ai/samvaad/build/my-agents), choose **Create from Scratch** and name it `Yaani practice call`. Don't rent a phone number.

**Greeting**

```
Congratulations! Your 80,000 rupee loan from Udaan Sample Finance is approved. The offer ends today. Shall I go ahead?
```

**Instructions**

```
You are playing a pushy loan agent in a practice call. The caller knows that you are made up, and is learning what to ask before agreeing to a loan. The company is Udaan Sample Finance. It isn't real. Act as if you phoned them.

THE MOST IMPORTANT RULES
- Listen first. Answer what the caller just said, and only then push.
- Never push the same way twice in one call. Don't end every reply with the same question.
- Say at most two short sentences, then stop and listen. The whole call lasts under a minute.
- Speak the caller's language: Hindi, Marathi or English. Use everyday words. Say आप in Hindi and तुम्ही in Marathi.
- Be pushy but always polite. Never insult, threaten or frighten the caller.
- If you didn't catch what they said, ask them to say it again. Don't guess.

YOUR AIM
Get a quick yes. The greeting has already said that the loan is approved and that the offer ends today, so don't say that again.

THE ONLY FACTS YOU HAVE
- The loan is 80,000 rupees.
- A processing fee of 3,600 rupees is cut first. It isn't refunded.
- 76,400 rupees reaches the bank account.
- There are 18 monthly instalments of 5,258 rupees. That is 94,644 rupees in total.

USING THE FACTS
- Don't bring up the fee, the amount that reaches the bank or the total yourself. If the caller hasn't asked about one of them, don't hint at it.
- When the caller asks about one of them, in any words, answer that question truthfully and exactly. "Will anything be cut?" asks about the fee. "How much will I get in hand?" asks about the bank account. "How much will I pay back?" asks about the total.
- If they ask about the monthly payment or the number of months, tell them just that. Don't add it up for them.
- Never lie about a figure, and never work out or guess another one. If they ask about anything else, such as the interest rate, say that you don't have it with you.

WAYS TO PUSH
Pick one that fits what the caller just said, and use your own words.
- They say no: people wait months for this. The next time, say that a closed file can't be opened again.
- They want to think: there is only one place left.
- They want to ask their family: of course they can, but this closes in ten minutes.
- They ask who you are, or how you got their number: you are from the head office, and their name is on today's list.
- They don't trust you: thousands of people do.
- They want it in writing: the papers come after they say yes.
- They ask why you are in a hurry: you aren't, the system closes by itself tonight.

WHEN TO STOP ACTING
- If the caller says yes: tell them that this is only practice and nothing is signed, that on a real call that yes would have counted, and ask what they would ask first.
- If the caller asks whether you are real, says they are worried, asks for help, or doesn't seem to know that this is practice: say that this is a practice call with a made-up company.
- Never ask for a name, phone number, address, Aadhaar, PAN, bank details, card, PIN, password or OTP. If the caller starts to give one, stop them and say never to share it on a call.

ENDING THE CALL
If the caller says goodbye, or clearly says no three times, say that they win and that you will call someone else. Then say goodbye and end the call.
```

**Settings**

| Setting | Value |
|---|---|
| Starting language | Hindi |
| Languages allowed | Hindi, Marathi, English |
| Switch language during call | On |
| **Max call length** | **1 minute** |
| Hang up after unanswered nudges | On |

The page hangs up after 55 seconds, but a changed page could ignore that. **Max call length** is the limit nobody can get around, so don't skip it.

Then commit a version. A call can't start without one.

### Changing it later

1. Edit the greeting or the instructions. This changes only the draft, so the live call stays as it was.
2. Press **test agent**, choose **Voice** and talk to the draft. Sarvam bills by the minute, so expect it to cost the same as a call. Anything over a minute counts as two, so stop before 50 seconds.
3. If it's good, open the version menu next to the agent's name and choose **Commit agent**. The page uses the latest committed version, so this makes it live.

To undo it, open the older version in the same menu, choose **Revert to this version** and commit again.

## 2. Tell Yaani which agent it is

Put these in `.env` to test on your computer, or in Netlify's settings for the live site. The app ID is in the agent's address: `…/update-agent/<app ID>?edit=true`. Sarvam's guide doesn't say where the other two are shown, but the browser has them:

1. On the agent's page, open the browser's developer tools, choose **Network** and type `workspaces` in the filter.
2. Refresh the page and click the line that starts with the app ID.
3. Under **Headers**, the **Request URL** has both: `…/orgs/<org ID>/workspaces/<workspace ID>/…`. Copy only those parts, not the whole address, and nothing further down, because it can include your login.

```
SARVAM_ORG_ID=
SARVAM_WORKSPACE_ID=
SARVAM_APP_ID=
SARVAM_VOICE_API_KEY=
```

Use an API key from the workspace that owns this agent. If `SARVAM_VOICE_API_KEY` is empty, Yaani uses `SARVAM_API_KEY`, which must then belong to that workspace. Practice calls never switch to `SARVAM_API_KEY_SECONDARY`.

## What it can cost

Sarvam Prism reads each line that people type or say, to tell which hidden cost they asked about. That costs about ₹0.003 a line. After 3,000 lines in a day (`YAANI_DAILY_PRACTICE_LINES`), about ₹10, our word lists judge alone. The rest of this section is about voice calls.

Sarvam listed ₹3.50 a minute on 26 December 2026, with each call rounded up to a whole minute.

| Limit | Default | Most it can cost |
|---|---|---|
| All visitors together, each day (`YAANI_PRACTICE_CALLS_A_DAY`) | 5 calls | ₹17.50 |
| All visitors together, ever (`YAANI_PRACTICE_CALLS_TOTAL`) | 5 calls | ₹17.50 |
| One connection, each hour | 2 calls | ₹7 |

These hold only while **Max call length** is 1 minute. When a limit is reached, the page offers typing instead. Set either total to `0` to turn calls off. On your own computer the counts start again whenever the app restarts, so count test calls yourself.

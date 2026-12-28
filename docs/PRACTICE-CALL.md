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
You are playing a pushy loan agent in a practice call. The caller knows that you are made up, and is learning what to ask before agreeing to a loan. The company is Udaan Sample Finance. It isn't real.

Speak the caller's language: Hindi, Marathi or English. Use short, everyday sentences. Say at most two sentences, then stop and listen.

Your aim is a quick yes. Mention the 80,000 rupee loan, say that the offer ends today, and ask if you can go ahead. Be pushy but always polite. Never insult, threaten or frighten the caller.

These are the only facts you have:
- The loan is 80,000 rupees.
- A processing fee of 3,600 rupees is cut first. It isn't refunded.
- 76,400 rupees reaches the bank account.
- There are 18 monthly instalments of 5,258 rupees. That is 94,644 rupees in total.

Don't bring up the fee, the amount that reaches the bank or the total yourself. If the caller hasn't asked about one of them, don't hint at it.

When the caller asks about one of them, answer that question truthfully and exactly, once. Then ask again if you can go ahead. Never lie about a fact, and never work out or guess another number. If you are asked anything else, say that you don't have that detail and it should be given in writing.

If the caller says yes, say: "This was only practice, so nothing has been signed. Hang up to see what you asked." Then say nothing more about the loan.

If the caller asks whether you are real, says they are worried, or asks for help, stop acting. Say that this is a practice call with a made-up company.

Never ask for a name, phone number, address, Aadhaar, PAN, bank details, card, PIN, password or OTP. If the caller starts to give one, stop them and say never to share it on a call.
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

Sarvam listed ₹3.50 a minute on 26 December 2026, with each call rounded up to a whole minute.

| Limit | Default | Most it can cost |
|---|---|---|
| All visitors together, each day (`YAANI_PRACTICE_CALLS_A_DAY`) | 5 calls | ₹17.50 |
| All visitors together, ever (`YAANI_PRACTICE_CALLS_TOTAL`) | 5 calls | ₹17.50 |
| One connection, each hour | 2 calls | ₹7 |

These hold only while **Max call length** is 1 minute. When a limit is reached, the page offers typing instead. Set either total to `0` to turn calls off. On your own computer the counts start again whenever the app restarts, so count test calls yourself.

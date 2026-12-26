# How Yaani uses Sarvam Cowork

Two ways: the agents behind Cowork try to fool our questions, and Cowork itself drafted the lines for the practice page.

## An agent that tries to trick Yaani

The Agree button must open only for someone who understood. So we let an agent try to get past it.

1. Our code makes the agent on [Sarvam Managed Agents](https://docs.sarvam.ai/managed-agents/overview), the agents behind Cowork: [examiner.ts](../apps/yaani/lib/examiner.ts) says what it does, and [agents.ts](../apps/yaani/lib/agents.ts) calls the API.
2. It gets one question, the lines of the contract and what is true. It has never been told how Yaani grades.
3. It writes 12 answers: 4 right ones, 4 mistakes, and 4 that sound sure and prove nothing, such as "My friend said it covers the full fee.".
4. Yaani grades each one exactly as it grades a customer.

Any business can do this in the [developer portal](https://yaani.angarkar.tech/portal), with the button **Try to trick it**. We did it to our own questions, and [examined.json](../tests/examined.json) keeps every answer:

| Round | Tricks that got through | Right answers accepted at once |
|---|---|---|
| 1, before any fix | **1 of 120**: "I guess the extra charge is around a thousand." | 16 of 60 |
| 2, with new answers after the fixes | **0 of 112** | 29 of 56 |
| 3, with new answers again | **0 of 104** | 34 of 52 |
| 4, with new answers again | **0 of 104** | 31 of 52 |

Yaani asked again after the other right answers. It called two of them wrong, and both do stop before the total. After each round we taught Yaani the ordinary sentences it had missed. Rounds 2 to 4 have fewer answers because one and two of their 15 requests failed. [EVIDENCE.md](../docs/EVIDENCE.md) shows all of it.

## Lines for the practice page

Sarvam Cowork drafted what the pushy agent says in four practice situations on [/practice](https://yaani.angarkar.tech/practice): a loan app, a gold loan, a phone on "no-cost" EMI, and a loan with insurance added. It wrote 84 lines in English, Hindi and Marathi.

| File | What it is |
|---|---|
| [prompt.txt](prompt.txt) | What we asked Cowork, on 26 December 2026 |
| [practice-lines.txt](practice-lines.txt) | Its answer. Copying from the chat lost the line breaks, so we put those back. No word is changed |
| [edits.json](edits.json) | The 18 lines we changed, each with the reason |
| [scripts/cowork-lines.mjs](../scripts/cowork-lines.mjs) | Checks every line, applies the edits and writes the file the page reads |

Run `npm run cowork` to build that file again.

### Who decides what

Cowork wrote words, never figures. Its lines have gaps such as `{fee}`, and [situations.ts](../apps/yaani/lib/situations.ts) fills them. The build stops if a line has a number of its own, a missing or extra gap, or the wrong script. Our code also decides which questions a person asked.

These lines were written in Cowork's own app, so the practice page has no need to call it. The agent above is the part that our code runs.

The Hindi and Marathi still need a fluent speaker's review.

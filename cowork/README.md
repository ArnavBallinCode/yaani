# How Yaani uses Sarvam Cowork

Sarvam Cowork drafted what the pushy agent says in four practice situations on [/practice](https://yaani.angarkar.tech/practice): a loan app, a gold loan, a phone on "no-cost" EMI, and a loan with insurance added. It wrote 84 lines in English, Hindi and Marathi.

| File | What it is |
|---|---|
| [prompt.txt](prompt.txt) | What we asked Cowork, on 26 December 2026 |
| [practice-lines.txt](practice-lines.txt) | Its answer. Copying from the chat lost the line breaks, so we put those back. No word is changed |
| [edits.json](edits.json) | The 18 lines we changed, each with the reason |
| [scripts/cowork-lines.mjs](../scripts/cowork-lines.mjs) | Checks every line, applies the edits and writes the file the page reads |

Run `npm run cowork` to build that file again.

## Who decides what

Cowork wrote words, never figures. Its lines have gaps such as `{fee}`, and [situations.ts](../apps/yaani/lib/situations.ts) fills them. The build stops if a line has a number of its own, a missing or extra gap, or the wrong script. Our code also decides which questions a person asked.

Cowork is a workspace for people, so the site doesn't call it. Its work was done before the build.

The Hindi and Marathi still need a fluent speaker's review.

# Can someone finish a loan check on their phone?

## Repeatable browser checks

Use Node 24 and Chrome. Start a production build from the repository root in one terminal.

```sh
npm ci
npm run build
cd apps/yaani
node ../../node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000
```

In a second terminal, install the driver outside the repository. The optional argument is the local port.

```sh
driver=$(mktemp -d)
npm install --prefix "$driver" playwright-core@1.66.1
NODE_PATH="$driver/node_modules" node scripts/check-phone.cjs 3000
```

**Automated run, 27 December 2026.** The local production build passed in headless Chrome at 360 × 800 with a touch viewport and 1280 × 800. Each width used a fresh browser context.

| Page | What passed |
| --- | --- |
| Home | The locked button was on the first screen, also at 360 × 640. An acknowledgement and a wrong guess kept Agree locked. A different loan appeared. Only the right amount opened the sample. |
| Listen | Played A and B by keyboard. Starting B paused A. All three pairs revealed the saved results. When audio was blocked, the Marathi scripts and answers still worked. |
| Practice | Run again on 29 December 2026 with the new page. Simulated microphone denial offered typing. With no connection, our word lists alone found three typed questions out of three, each beside its line. With calls marked closed, the call link was gone and typing still worked. A simulated Prism reading was heard and answered. |
| Compare | Chrome recorded synthetic audio. A simulated service error offered typing. The comparison button became usable after entering text. |
| Cancel | The WhatsApp link contained the complete visible draft and source quote with no addressee. The test never opened WhatsApp. |

The script checks horizontal overflow and uncaught page errors. It isolates the homepage exercise from the embedded widget and blocks external requests and server writes. The simulated call availability and speech failure tell us nothing about live credits, phone acoustics or how a browser handles permission prompts.

## Embedded loan and number entry

The [widget check](../scripts/check-widget.cjs) uses the real local session and verification endpoints. Rebuild in a clean checkout without provider keys. Use the same origin at build and runtime because the build limits which sites may display the widget. Stop the first local server before starting this one.

```sh
export YAANI_ORIGIN=http://127.0.0.1:3000 YAANI_ALLOW_LOCALHOST=1
export SARVAM_API_KEY='' SARVAM_API_KEY_SECONDARY=''
export YAANI_SECRET_LOAN="$(node -p 'crypto.randomUUID()')"
npm run build
cd apps/yaani
node ../../node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000
```

In the second terminal, use the driver installed above from the repository root.

```sh
NODE_PATH="$driver/node_modules" node scripts/check-widget.cjs

# A narrower viewport in WebKit. Install the matching driver browser once.
"$driver/node_modules/.bin/playwright-core" install webkit
NODE_PATH="$driver/node_modules" node scripts/check-widget.cjs --webkit --narrow
```

The browser opens the loan at the top and starts the widget near the bottom of the page. After the fee explanation and each Next, the beginning of the new step must be visible. The typed reply and Send must fit together. The old build could leave the first repayment line above the screen and the Send button outside a narrow WebKit frame.

On 27 December the local check passed in Chrome and WebKit at 320 × 650, 412 × 852 and 768 × 950 in each of the three languages. All 18 runs completed host verification. These are scripted browser checks. Use the physical phone test below to check the real keyboard.

At 360 × 800 in Chrome, English, Hindi and Marathi each reached the fictional host’s confirmation page. An uncertain deposit prompted an empty amount field. Switching between digits and words kept the draft and input focus. The deposit alone did not clear the shortfall check. A guess at the penalty kept the host locked.

The automated check covers the browser’s input mode. On a physical phone, check whether the number pad opens, whether the input stays visible and whether switching to words lets you ask a question.

## Physical devices and fluent speakers

**Pending.** Use a fresh tab on the HTTPS site. Try Android Chrome on an entry-level phone and Safari on an iPhone. Repeat once on a slow connection. Use the fictional samples only. Before voice testing, explain where audio goes and get permission. A live practice call may be recorded by Sarvam and uses a limited slot. Skip it unless the team has budgeted for the test.

1. On the homepage, pick a language, try “Yes, I understood”, then choose ₹80,000. Check the ₹3,600 source line and the ₹76,400 result. On the next loan, confirm that the old answer cannot unlock it.
2. Open [the full loan](https://yaani.angarkar.tech/demo/loan). Deny the microphone and finish by typing. In a separate run, stop twice on the same question with a wrong answer. Confirm the agreement stays locked and human help is offered.
3. With permission, try the spoken check in a quiet room and with background noise. Check captions against what you said. Correct a misheard amount and make sure it does not count as a wrong attempt. Leave during recording and check the phone’s microphone indicator turns off.
4. In practice, ask about the deduction, bank credit and total repayment. Verify each answer against its line. On the offers example, check the smaller monthly payment costs ₹6,156 more overall and that the downloaded report opens.
5. In the cancellation example, preview the WhatsApp draft only with the tester’s consent. Confirm the full quote, then back out without choosing a recipient or sending anything.
6. Repeat key steps with large text and TalkBack or VoiceOver. Check focus after a retry, tap targets, labels and whether the keyboard hides an action. Switch to typing if speech fails.

Ask a fluent Hindi speaker and a fluent Marathi speaker to review the prompts, captions, audio, retry explanations and labels independently. Have each explain in their own words who receives the money, which fee is deducted first and whether the late charge applies once or per missed date. Check amounts, negations and mixed-language replies. Flag any changed meaning before marking a translation reviewed.

Record only the build, device model, OS/browser versions, language, connection, step, outcome (passed, failed or skipped), and a reproducible issue using fictional figures. Keep names, recordings, transcripts and private papers out of the log. Leave untested combinations marked pending.

## Full agreement with microphone access denied

On the same keyless local build as the embedded check, run the following with the driver and its WebKit browser installed.

```sh
NODE_PATH="$driver/node_modules" node scripts/check-agreement.cjs
```

The test blocks microphone capture and external requests. It checks the checkbox lock, typing fallback, the visible processing-fee clause after an acknowledgement, the late-payment clause, and the choice to leave before the fictional host verifies the result. It runs in Chrome at 1280 × 820 and WebKit at 320 × 650. Physical phones, native keyboards and microphone accuracy need separate trials.

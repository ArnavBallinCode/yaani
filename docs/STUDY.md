# Can people use a loan explanation on a new offer?

This is a **study protocol**. It contains no participant results. The [exercise](/apps/yaani/app/impact/page.tsx) measures three decisions about fictional loans. It cannot establish money saved, the accuracy of speech recognition or a causal effect.

In `yaani-loans-v2`, the smaller monthly payment runs for longer on both [sheets](/apps/yaani/lib/impact.ts). It costs more overall on X and less on Y. The lesson shows how to multiply each payment by the number of months and compare the totals. Do not tell participants which pattern to expect.

## Run a session

1. Recruit consenting adults outside the project. Aim for 15–25 first-time participants. Decide the sample size before starting. Ask fluent speakers to review the language they will use. No real loan, personal details, account or microphone is needed.
2. Alternate the [X then Y](https://yaani.angarkar.tech/impact?order=xy) and [Y then X](https://yaani.angarkar.tech/impact?order=yx) links in recruitment order. Both rounds use different numbers. Each offers two options with the same amount credited. The cheaper letter switches. The [plain link](https://yaani.angarkar.tech/impact) randomly picks an order and may leave the groups uneven.
3. Let the participant choose a language, review the purpose and privacy information, then start or leave. Do not coach them or ask them to hurry. They can choose “Not sure”, ask for help or erase the session at any time. If you help, ask them to mark that round.
4. The first sheet checks bank credit, two missed payments and total repayment. Yaani then explains the arithmetic from those lines. A fresh sheet tests the same skills. No answer unlocks a contract. Time includes interruptions during each sheet but excludes the explanation.
5. Ask separately whether the participant wants to contribute their result. They can show the final summary or download the optional JSON and decide whether to share it. Nothing is submitted automatically. It contains the study version, language, sheet order, per-question outcomes, scores, elapsed seconds and assistance flags. It has no name, recording, raw answers or ID. Clearing the tab does not delete downloaded copies.

## Report honestly

Count one completed pair per consenting participant. Exclude test runs and repeated attempts. Record dropouts as a count only, with permission. Do not infer unique people from downloads. Keep no contact details or individual files after tallying. Do not publish participant files or small groups that might identify someone.

For each topic, report how many answered correctly before and after out of the same number of pairs. Keep “unsure” separate from incorrect. Report how many improved, stayed the same or declined out of three, median time on each sheet, how many needed help, and how many completed both sheets independently. State both order counts and any unevenness, failures or missing data.

A small volunteer sample, reading practice and differences between sheets can all affect the results. Someone could guess or simply switch letters after the worked example. A correct choice alone cannot show how they reached it.

## Tally consented summaries offline

Keep versions separate. In `yaani-loans-v1` the larger payment won on both sheets. Never relabel or pool those exports with v2. The current script accepts only `yaani-loans-v2` and labels its output with that version. A missing or different version stops the whole batch without printing counts.

Keep the files outside the repository. Remove trial runs, copies and repeat attempts before running the command. The script catches repeated file references but cannot tell whether two files came from the same person.

```sh
node scripts/tally-study.mjs /private/consented/*.json
```

Use `--dropouts N` before the paths only if you recorded that count with permission. The script validates every pair before printing any aggregate. Check the group size before sharing results and delete the individual files after tallying.

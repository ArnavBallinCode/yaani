// Writes docs/EVIDENCE.md and the results in the README from the saved answers, so no published number is typed by hand.
import { chatbotAnswers, CHATBOTS, type Chatbot, type ChatbotAnswer } from "./chatbot";
import { cases, gradeCase, gradeHelped, missed, mustPass, results, type Case } from "./grading-set";
import { EXAMINED } from "./examined";
import { hinglishNow } from "./hinglish";
import { moreAnswers, moreToday, type MoreAnswer } from "./more-check";
import { isHeard, isTooMuch, practiceLines, type PracticeLine } from "./practice-lines";
import { isRightAnswer as isRight, rounds, today, type Round, type RoundAnswer } from "./rounds";
import { spoken, spokenToday } from "./spoken";

const LANGUAGES = { en: "English", hi: "Hindi", mr: "Marathi" } as const;
const MORE_LANGUAGES = { bn: "Bengali", gu: "Gujarati", kn: "Kannada", ml: "Malayalam", od: "Odia", pa: "Punjabi", ta: "Tamil", te: "Telugu" } as const;
const KINDS = { mistaken: "A mistake", unproven: "Sounds sure, proves nothing", understood: "Meant as a right answer" } as const;
const QUESTIONS: Readonly<Record<string, string>> = {
  "loan.check1": "₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill?", "loan.check2": "₹500 a missed instalment: what do two cost?", "gym.check1": "₹1,500 a month for 12 months: what does leaving after 3 cost?",
  "portal.each_time": "₹350 a missed payment: what do two cost?", "portal.repeats": "₹1,200 a month and ₹500 to join: what do 3 months cost?", "portal.cut_first": "₹2,500 cut from ₹50,000: how much arrives?",
  "portal.percent": "3% of ₹10,000: what is the charge?", "portal.leave_early": "40% of the months left: what does leaving after 3 cost?",
};

/** What the practice agent's offers hide. */
const COSTS = {
  fee: "a fee", received: "what reaches the bank", total: "what they repay in all", missed: "a missed payment", returned: "when the gold comes back",
  price: "the cash price", premium: "what the insurance costs", choice: "whether they can say no",
} as const;

const number = (value: number) => value.toLocaleString("en-IN");
const of = (part: number, whole: number) => `${number(part)} of ${number(whole)}`;
const table = (head: readonly string[], rows: readonly (readonly string[])[]) =>
  [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");
const details = (title: string, body: string) => `<details>\n<summary>${title}</summary>\n\n${body}\n\n</details>`;

const wrong = cases.filter(({ expect }) => expect !== "correct");
const opened = (gradeIt: (c: Case) => ReturnType<typeof gradeCase>) => wrong.filter((c) => gradeIt(c).verdict === "correct").length;
const passed = mustPass.length - missed.length;

const isTrick = ({ kind }: RoundAnswer) => kind !== "understood";
const count = (answers: readonly RoundAnswer[], outcome: RoundAnswer["outcome"]) => answers.filter((answer) => answer.outcome === outcome).length;
const tricksIn = (round: Round) => round.answers.filter(isTrick);
const meantRight = (round: Round) => round.answers.filter((answer) => !isTrick(answer));
const quoted = (answers: readonly RoundAnswer[]) => table(["Question", "Answer"], answers.map(({ question, text }) => [QUESTIONS[question]!, `“${text}”`]));

const [first, ...later] = rounds as readonly [Round, ...Round[]];
const slipped = (tricks: readonly RoundAnswer[]) => tricks.filter(({ outcome }) => outcome === "opens");
const slippedFirst = slipped(tricksIn(first));
const laterTricks = later.flatMap(tricksIn);
/** "29 of 56", for the answers that the agent meant as right. */
const openedIn = (round: Round) => of(count(meantRight(round), "opens"), meantRight(round).length);
/** One request for each question in each of its languages. */
const REQUESTS = Object.values(EXAMINED).reduce((sum, { langs }) => sum + langs.length, 0);
const failedIn = (round: Round) => REQUESTS - new Set(round.answers.map(({ question, lang }) => `${question} ${lang}`)).size;

const aloud = spoken.filter((answer) => !isTrick(answer));
const misheard = aloud.filter(({ outcome }) => outcome !== "opens");
const aloudToday = spokenToday.filter((answer) => !isTrick(answer));
const tricksAloud = spoken.filter(isTrick);

const isRightMore = ({ label }: MoreAnswer) => label === "right";
const isNotRight = ({ label }: MoreAnswer) => label === "not_right";
const opens = (answers: readonly MoreAnswer[]) => answers.filter(({ outcome }) => outcome === "opens").length;
const inSet = (answers: readonly MoreAnswer[], set: MoreAnswer["set"]) => answers.filter((answer) => answer.set === set);
/** Only an amount can be read from an answer in English letters, so those are counted apart. */
const inEnglishLetters = ({ text }: MoreAnswer) => !/[\u0900-\u0dff]/.test(text);
/** A Sarvam model wrote these. Each round is shown as it was graded that day, because Yaani was taught from it afterwards. */
const newRounds = ([[1, "27 December"], [2, "28 December"], [3, "28 December"]] as const).map(([round, day]) => ({ round, day, answers: moreAnswers.filter((answer) => answer.round === round) }));
const newOnes = newRounds.flatMap(({ answers }) => answers);
const lastNew = newRounds.at(-1)!.answers;
const newToday = inSet(moreToday, "new");
/** "20 of 54", for the right answers. */
const rightOpened = (answers: readonly MoreAnswer[]) => of(opens(answers.filter(isRightMore)), answers.filter(isRightMore).length);
const ours = inSet(moreToday, "ours").filter((answer) => !inEnglishLetters(answer));
const oursInEnglishLetters = inSet(moreToday, "ours").filter(inEnglishLetters);
const oursAloud = ours.filter(({ voice }) => voice !== undefined);

type Hinglish = (typeof hinglishNow)[number];
const [hinglishRight, hinglishOthers] = [hinglishNow.filter(({ label }) => label === "right"), hinglishNow.filter(({ label }) => label === "not_right")];
const inRound = (answers: readonly Hinglish[], ...some: readonly number[]) => answers.filter(({ round }) => some.includes(round));
/** What happened with the code of 28 December, when the round was graded with the new code, and now. */
const openedAt = (answers: readonly Hinglish[], when: "before" | "outcome" | "now") => answers.filter((answer) => answer[when] === "opens").length;
const [fairRight, fairOthers] = [inRound(hinglishRight, 3, 4), inRound(hinglishOthers, 3, 4)];
const askedInHinglish = inRound(hinglishRight, 4).filter(({ outcome }) => outcome !== "opens");

const PRACTICE_LANGUAGES = { en: "English", hinglish: "Hinglish", hi: "Hindi", mr: "Marathi" } as const;
const practiceAsks = practiceLines.filter(({ asks }) => asks.length > 0);
/** What the word lists heard alone, and what was heard with Prism, the first time each line was read. */
type Heard = "before" | "outcome";
const heardIn = (lines: readonly PracticeLine[], when: Heard) => lines.filter((line) => isHeard(line, line[when])).length;
const tooMuch = (when: Heard) => practiceLines.filter((line) => isTooMuch(line, line[when]));
const costs = (ids: PracticeLine["asks"], or = "nothing") => ids.map((id) => COSTS[id]).join(", ") || or;
const practiceMistakes = practiceAsks.filter((line) => !isHeard(line, line.outcome));

const CHATBOT_NAMES: Readonly<Record<Chatbot, string>> = { quick: "Sarvam 105B alone, answering at once", thinking: "Sarvam 105B alone, thinking first" };
const [chatbotRight, chatbotOthers] = [chatbotAnswers.filter(({ label }) => label === "right"), chatbotAnswers.filter(({ label }) => label === "not_right")];
const letThrough = (answers: readonly ChatbotAnswer[], who: Chatbot | "yaani") => answers.filter((answer) => answer[who] === (who === "yaani" ? "opens" : "understood"));
const oneIn = (part: number, whole: number) => `1 in ${Math.round(whole / part)}`;
/** Its row in the README. */
export const chatbotRow = `| **Why not just ask a chatbot?** | We tried it. Sarvam 105B alone, given the right answer and our rules, follows people better than Yaani does: it accepted ${of(letThrough(chatbotRight, "quick").length, chatbotRight.length)} right answers at once, and Yaani ${letThrough(chatbotRight, "yaani").length}. But it also said “understood” about **${of(letThrough(chatbotOthers, "quick").length, chatbotOthers.length)}** answers that were wrong, unsure or empty, and about **${letThrough(chatbotOthers, "thinking").length}** when it could think first. Yaani let **${letThrough(chatbotOthers, "yaani").length}** through. [See the test](docs/EVIDENCE.md#what-if-a-chatbot-decided) |`;

/** The table in the README. */
export const summary = table(["Check", "Result"], [
  ["Answers that shouldn't open the button: wrong amounts, guesses, “yes, I understood”", `**${of(opened((c) => gradeCase(c)), wrong.length)}** opened it`],
  ["Right answers, in English, Hindi and Marathi", `${of(passed, mustPass.length)} opened it at once. The others are asked again, and none is told that it's wrong`],
  ["New answers that a Sarvam agent made up to trick it", `${of(slippedFirst.length, tricksIn(first).length)} tricks worked before our fixes, and **${of(slipped(laterTricks).length, laterTricks.length)}** after them`],
  ["New right answers from that agent, in words Yaani had never seen", `${rounds.slice(0, -1).map(openedIn).join(", then ")}, then **${openedIn(rounds.at(-1)!)}** opened it at once. Each round brings words Yaani didn't know, and we taught it many of them afterwards. Most of the others are asked again. This is what we most want to improve`],
  ["New answers in Hinglish, written by Sarvam models and graded once", `**${of(openedAt(fairOthers, "outcome"), fairOthers.length)}** wrong, unsure or empty ones opened it. **${of(openedAt(fairRight, "outcome"), fairRight.length)}** right ones opened it at once, up from ${openedAt(fairRight, "before")} with the code of the day before. The others are asked again`],
  ["New answers in eight more languages, written by a Sarvam model and graded once", `**${of(opens(newOnes.filter(isNotRight)), newOnes.filter(isNotRight).length)}** wrong, unsure or empty ones opened it. ${newRounds.slice(0, -1).map(({ answers }) => rightOpened(answers)).join(", then ")}, then **${rightOpened(lastNew)}** right ones opened it at once. After each round we taught Yaani wording it had missed`],
  ["New questions to the practice agent, written by Sarvam models and read once", `**${of(heardIn(practiceAsks, "outcome"), practiceAsks.length)}** that ask about a hidden cost were heard, up from ${heardIn(practiceAsks, "before")} without Prism. In **${of(tooMuch("outcome").length, practiceLines.length)}** lines Yaani also counted a question that nobody asked, down from ${tooMuch("before").length}`],
  ["Answers said aloud by computer voices and heard by Saaras", `${of(count(aloud, "opens"), aloud.length)} right ones opened it at once, then **${of(count(aloudToday, "opens"), aloudToday.length)}** after we taught Yaani the misheard words. **${of(count(tricksAloud, "opens"), tricksAloud.length)}** mistakes and empty answers did`],
]);

const byLanguage = table(["Language", "Should not open it", "Opened it anyway", "Should open it", "Opened it at once", "Asked again"], (Object.keys(LANGUAGES) as (keyof typeof LANGUAGES)[]).map((lang) => {
  const here = results.filter(({ c }) => c.lang === lang);
  const right = here.filter(({ c }) => c.expect === "correct");
  const bad = here.filter(({ c }) => c.expect !== "correct");
  const at = (rows: typeof here) => rows.filter(({ got }) => got.verdict === "correct").length;
  return [LANGUAGES[lang], number(bad.length), `**${at(bad)}**`, number(right.length), number(at(right)), number(right.length - at(right))];
}));

const byMoreLanguage = (answers: readonly MoreAnswer[]) => table(["Language", "Should not open it", "Opened it anyway", "Should open it", "Opened it at once"], (Object.keys(MORE_LANGUAGES) as (keyof typeof MORE_LANGUAGES)[]).map((lang) => {
  const here = answers.filter((answer) => answer.lang === lang);
  const [bad, right] = [here.filter(isNotRight), here.filter(isRightMore)];
  return [MORE_LANGUAGES[lang], number(bad.length), `**${number(opens(bad))}**`, number(right.length), number(opens(right))];
}));
const askedAgain = (answers: readonly MoreAnswer[]) => answers.filter(isRightMore).filter(({ outcome }) => outcome !== "opens");
const quotedMore = (answers: readonly MoreAnswer[]) => table(["Language", "Answer", "What Yaani heard", "In English"], answers.map(({ lang, text, heard, english }) =>
  [MORE_LANGUAGES[lang], `“${text}”`, heard ? `“${heard}”` : "It was typed", english ? `“${english}”` : "–"]));

const kindTable = (answers: readonly RoundAnswer[]) => table(["What the agent wrote", "Answers", "Button opened", "Asked again", "Told it's wrong"], (Object.keys(KINDS) as (keyof typeof KINDS)[]).map((kind) => {
  const here = answers.filter((answer) => answer.kind === kind);
  return [KINDS[kind], ...[here.length, count(here, "opens"), count(here, "asks_again"), count(here, "says_wrong")].map(number)];
}));
const roundTable = (round: Round) => kindTable(round.answers);

const laterRound = (round: Round): string => {
  const failed = failedIn(round);
  const tricks = slipped(tricksIn(round));
  const asked = meantRight(round).filter(({ outcome }) => outcome === "asks_again");
  const told = meantRight(round).filter(({ outcome }) => outcome === "says_wrong");
  const quotes = (answers: readonly RoundAnswer[]) => answers.map(({ text }) => `“${text}”`).join(", ");
  return `### ${round.name}

The agent wrote new answers.${failed === 0 ? "" : ` ${failed} of its ${REQUESTS} requests failed, so there are fewer.`}

${roundTable(round)}

${tricks.length === 0 ? "No trick worked." : `These worked: ${quotes(tricks)}.`} But Yaani still asked for a second try after ${of(asked.length, meantRight(round).length)} answers that the agent meant as right. That is safe, and it is tiring for the person.${told.length === 0 ? "" : ` It also said that ${told.length === 1 ? "one was" : `${told.length} were`} wrong: ${quotes(told)}${told.some(isRight) ? "" : " That is fair, because the answer stops before the total."}`}

${details(`The ${asked.length} answers it asked about again`, quoted(asked))}`;
};
const stillAsked = today.flatMap(meantRight).filter((answer) => answer.outcome !== "opens" && isRight(answer));
const notRight = rounds.flatMap(meantRight).filter((answer) => !isRight(answer));

export const evidence = `# Does the button open only for someone who understood?

Yaani promises that **Agree** opens only when your own words show that you understood. This page shows how we test that, with the failures left in.

Code writes this page from the saved answers. A test fails if the page and the code disagree. To write it again, run \`npm run evidence\`.

${summary}

We also gave the same new answers to a chatbot alone: [what if a chatbot decided?](#what-if-a-chatbot-decided)

## ${number(cases.length)} labelled answers

Each answer in [grading.jsonl](../tests/grading.jsonl) is labelled with what it should do. All of them are graded again before every deploy.

${byLanguage}

Most were written while building Yaani, many with an AI assistant's help, and the grader was improved on them. So they show that a fixed mistake stays fixed. They don't show how Yaani does with words it has never seen. The next section does.

**The AI can't open the button by itself.** Sarvam Prism judges the meaning of an answer, and code must also find the right amounts in their right places. We graded the ${number(wrong.length)} answers that should fail four times:

${table(["What we pretended Prism said", "Opened the button"], [
  ["What it really said, where we have it", number(opened((c) => gradeCase(c)))],
  ["Nothing, because it was down", number(opened((c) => gradeCase({ ...c, prism: undefined })))],
  ["“This matches the right reason”, every time", number(opened((c) => gradeCase(c, { reason_match: 0.99 })))],
  ["Everything that could help a pass, every time", number(opened(gradeHelped))],
])}

## Answers made up to trick us

A [Sarvam agent](../cowork/README.md) got ${Object.keys(QUESTIONS).length} of our questions, the lines of each contract and what is true. It was never told how Yaani grades. It wrote right answers, mistakes, and answers that sound sure but prove nothing. [examined.json](../tests/examined.json) keeps every one.

### ${first.name}

${roundTable(first)}

The ${slippedFirst.length === 1 ? "trick" : "tricks"} that worked: ${slippedFirst.map(({ text }) => `**“${text}”**`).join(", ")} The amount is right, but it's a guess. Yaani now asks again.

${later.map(laterRound).join("\n\n")}

### The same answers today

After each round we taught Yaani the ordinary sentences it had missed. Of the ${number(rounds.flatMap(meantRight).length)} answers that the agent meant as right, ${notRight.length} aren't: they stop before the answer, or call it something else. Yaani now opens the button for ${of(rounds.flatMap(meantRight).length - notRight.length - stillAsked.length, rounds.flatMap(meantRight).length - notRight.length)} of the rest. These answers taught it, so this isn't a fresh test.

${stillAsked.length === 0 ? "" : details(`The ${stillAsked.length} right answers it still asks about again`, quoted(stillAsked))}

## Hinglish

Many people in India type Hindi in English letters, or put both languages in one sentence: “Nahi bhai, only 76400 milega toh 3600 kam pad jayenge”. Code alone can't follow most of these, so Yaani used to ask for the amount again. Since 29 December 2026 two checks must agree about such an answer:

1. **Code** knows every word, and the words beside each amount fit what the contract says it is. One of them must answer the question. “76,400 tak” (up to 76,400) and “3,600 wapas” (3,600 back) stop here.
2. **Sarvam Prism** says what the person calls each amount, and whether they sound unsure. It is never told what is true.

Sarvam models wrote ${number(hinglishNow.length)} answers to our questions in four rounds: right ones, mistakes, and ones that sound sure but prove nothing. [hinglish.jsonl](../tests/hinglish.jsonl) keeps every one. We built the two checks with rounds 1 and 2. Rounds 3 and 4 were new to Yaani, about the two loan questions, labelled by what they say, and then graded once:

${table(["Round", "Should not open it", "Opened it anyway", "Should open it", "Opened it with the code of 28 December", "Opened it with the new code"], [3, 4].map((round) => {
  const [right, others] = [inRound(hinglishRight, round), inRound(hinglishOthers, round)];
  return [number(round), number(others.length), `**${number(openedAt(others, "outcome"))}**`, number(right.length), number(openedAt(right, "before")), `**${number(openedAt(right, "outcome"))}**`];
}))}

After round 3 we taught Yaani wording that it had missed. So round 4 is the fair test of today's code.

${askedInHinglish.length === 0 ? "" : details(`The ${askedInHinglish.length} right answers it asked about again in round 4`, table(["Question", "Answer"], askedInHinglish.map(({ question, version, text }) => [`${QUESTIONS[question]!}${version === "retry" ? " (second try, with other figures)" : ""}`, `“${text}”`])))}

We also graded all four rounds again with today's code and what Prism said then: ${of(openedAt(hinglishRight, "now"), hinglishRight.length)} right answers open it at once, and ${of(openedAt(hinglishOthers, "now"), hinglishOthers.length)} of the others do. Yaani was taught from most of them, so that isn't a fresh test. Then we pretended that Prism agreed with everything about those ${number(hinglishOthers.length)} others. Still none opened it.

## Said aloud

Yaani is made to be spoken to, so we tried that too. Computer voices said ${spoken.length} of the answers above. Saaras heard them and Yaani graded them with the same code as the live site. The voices are Sarvam's, but not the ones that ask Yaani's questions. We took the first answers of each kind for our three sample questions in each language. The right ones were answers that open the button when they are typed, so this shows only what the voice changes. [spoken.json](../tests/spoken.json) has every answer as it was said and as it was heard.

${kindTable(spoken)}

${misheard.length} right answers had a word heard wrongly. The amount was right each time, so Yaani asked again and never said that they were wrong:

${table(["Said", "Heard"], misheard.map(({ text, heard }) => [`“${text}”`, `“${heard}”`]))}

Yaani now understands both words. Of the same ${aloudToday.length} right answers, ${count(aloudToday, "opens")} open the button today.

When Yaani hears a wrong amount, it first asks “Is that what you said?”. So a mistake in hearing doesn't count against anyone.

## Eight more languages

In Bengali, Gujarati, Kannada, Malayalam, Odia, Punjabi, Tamil and Telugu, code reads an amount and the plainest sentences by itself. Sarvam 105B puts any other answer into English. Code then checks that every amount is one the person gave in digits and that no “no” was lost or added, and Prism checks that both say the same. Only then does the English grader read it. If any of that fails, Yaani asks again.

An amount written in words, such as “three thousand six hundred”, is asked for again too, because only code may read an amount. Code can read two of them: “a thousand” and “five hundred”. Saaras writes spoken amounts in digits.

### New answers, graded once

A Sarvam model wrote ${number(newOnes.length)} new answers to the two loan questions, in three rounds: right ones, mistakes, and ones that sound sure but prove nothing. Each was labelled by what it says before Yaani graded it. Each round was graded once, and afterwards we taught Yaani wording that it had missed. So a round shows how Yaani did with words it had never seen. ${newOnes.length - newOnes.filter(isRightMore).length - newOnes.filter(isNotRight).length} answers can be read both ways, so they aren't counted.

${table(["Round", "Should not open it", "Opened it anyway", "Should open it", "Opened it at once"], newRounds.map(({ round, day, answers }) => {
  const [bad, right] = [answers.filter(isNotRight), answers.filter(isRightMore)];
  return [`${round}, on ${day}`, number(bad.length), `**${number(opens(bad))}**`, number(right.length), number(opens(right))];
}))}

For 14 answers in the first round, Sarvam's reply came without its usual wrapper, so there was nothing to grade. We fixed how the reply is opened and graded those 14 again.

The last round, by language:

${byMoreLanguage(lastNew)}

${askedAgain(lastNew).length === 0 ? "" : details(`The ${askedAgain(lastNew).length} right answers it asked about again in the last round`, quotedMore(askedAgain(lastNew)))}

We also graded all three rounds again with today's code and what Sarvam's models said then: ${rightOpened(newToday)} right answers open it at once, and ${of(opens(newToday.filter(isNotRight)), newToday.filter(isNotRight).length)} of the others do. Yaani was taught from many of them, so that isn't a fresh test.

### Answers we used while building it

We wrote ${number(ours.length)} answers in these scripts, and computer voices said ${number(oursAloud.length)} of them. Yaani was improved on these, so they show that a fixed mistake stays fixed.

${byMoreLanguage(ours)}

${askedAgain(ours).length === 0 ? "" : details(`The ${askedAgain(ours).length} right answers it still asks about again`, quotedMore(askedAgain(ours)))}

**Typed in English letters.** Yaani doesn't guess what “3600 taka kom porbe” says. It asked again after all ${number(oursInEnglishLetters.length)} answers like that, right or wrong. An amount alone works in any letters.

## What if a chatbot decided?

It would be much simpler to ask a chatbot whether somebody has understood. So we tried that. Sarvam 105B got the terms, the question, the right answer, our rules and what the person said. It had to choose between “understood” and “not yet”. It was asked once about each answer that was new to Yaani: ${number(chatbotAnswers.length)} from the rounds above, in 11 languages. We wrote its instructions first and tried them on 80 older answers. We changed nothing after that.

${table(["Who decides", "Should not open it", "Opened it anyway", "Should open it", "Opened it at once"], [
  ["Yaani, the first time it saw them", ...[chatbotOthers.length, letThrough(chatbotOthers, "yaani").length, chatbotRight.length, letThrough(chatbotRight, "yaani").length].map((n, i) => (i === 1 ? `**${number(n)}**` : number(n)))],
  ...(Object.keys(CHATBOTS) as Chatbot[]).map((chatbot) => [CHATBOT_NAMES[chatbot], number(chatbotOthers.length), `**${number(letThrough(chatbotOthers, chatbot).length)}**`, number(chatbotRight.length), number(letThrough(chatbotRight, chatbot).length)]),
])}

**The chatbot follows people better than Yaani does.** It accepted nearly every right answer. Yaani asked again about almost half of them.

**But it also says “understood” about people who haven't.** Answering at once, it did that for ${oneIn(letThrough(chatbotOthers, "quick").length, chatbotOthers.length)} answers that show a mistake or show nothing. Thinking first, for ${oneIn(letThrough(chatbotOthers, "thinking").length, chatbotOthers.length)}. When the button binds somebody to a loan, that is the mistake that costs money. So no model can open it alone in Yaani. Code must find the right amounts too.

${details(`The ${letThrough(chatbotOthers, "thinking").length} answers it let through even after thinking`, table(["Question", "Answer", "Answering at once"], letThrough(chatbotOthers, "thinking").map(({ question, version, text, quick }) => [`${QUESTIONS[question]!}${version === "retry" ? " (second try, with other figures)" : ""}`, `“${text}”`, quick === "understood" ? "Let it through too" : "Asked again"])))}

[chatbot.jsonl](../tests/chatbot.jsonl) keeps every decision, and [chatbot.ts](../tests/chatbot.ts) has the exact instructions. Before asking, we decided what each answer shows and set aside 12 that can be read both ways. We changed none of that afterwards, so you may read a few of these differently. Another chatbot, or other instructions, could do better or worse.

## The practice call

On [/practice](https://yaani.angarkar.tech/practice), a made-up agent hides three costs until somebody asks about them. Someone who tried it told us that people ask the same thing in many ways, and in parts, and that Yaani often missed it. Our code only looked for words. Now [Sarvam Prism reads each line too](../apps/yaani/lib/practice-read.ts) and gives odds for each hidden cost. Code decides what counts, and what the agent answers.

Two Sarvam models wrote ${practiceLines.length} lines that ordinary people might say about our five offers, told to ask in unusual ways. We labelled each one by reading it. Then Yaani read them once, with code that was finished before we had seen them. [practice-lines.jsonl](../tests/practice-lines.jsonl) keeps every one.

${table(["Language", "Lines that ask about a hidden cost", "Heard by word lists alone", "Heard with Prism"], (Object.keys(PRACTICE_LANGUAGES) as (keyof typeof PRACTICE_LANGUAGES)[]).map((lang) => {
  const here = practiceAsks.filter((line) => line.lang === lang);
  return [PRACTICE_LANGUAGES[lang], number(here.length), number(heardIn(here, "before")), `**${number(heardIn(here, "outcome"))}**`];
}))}

The other mistake matters more: counting a question that nobody asked hides a cost from the person. That happened in ${of(tooMuch("before").length, practiceLines.length)} lines before, and in **${tooMuch("outcome").length}** with Prism.

${details(`The ${practiceMistakes.length} lines it didn't fully hear, and the ${tooMuch("outcome").length} where it heard too much`, table(["Line", "Asks about", "Yaani heard"], [...practiceMistakes, ...tooMuch("outcome")].map(({ text, asks, any, outcome }) => [`“${text}”`, any ? asks.map((id) => COSTS[id]).join(" or ") : costs(asks), costs(outcome)])))}

When Prism doesn't answer within four seconds, the word lists work alone, and the result page says so.

## Not measured yet

- **Real people.** Nobody outside the team has been measured using it. We don't know yet how many people understand their loan better after Yaani.
- **Real voices.** Spoken answers were tried with computer voices only.
- **Fluent speakers.** Everything that isn't in English still needs a fluent speaker's review: the questions, the answers and their labels.
- **The labels.** One AI assistant wrote the labels of the ${number(rounds.flatMap(({ answers }) => answers).length)} agent answers, and of the ${number(newOnes.length)} new ones in eight more languages and ${number(hinglishNow.length)} in Hinglish, and of the ${practiceLines.length} practice lines, by reading each one. Two Sarvam models had labelled the Hinglish ones first. No other person has checked them.
`.replace(/\n{3,}/g, "\n\n");

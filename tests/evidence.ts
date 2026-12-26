// Writes docs/EVIDENCE.md and the results in the README from the saved answers, so no published number is typed by hand.
import { cases, gradeCase, helpful, missed, mustPass, results, type Case } from "./grading-set";
import { EXAMINED } from "./examined";
import { rounds, today, type Round, type RoundAnswer } from "./rounds";

const LANGUAGES = { en: "English", hi: "Hindi", mr: "Marathi" } as const;
const KINDS = { mistaken: "A mistake", unproven: "Sounds sure, proves nothing", understood: "Meant as a right answer" } as const;
const QUESTIONS: Readonly<Record<string, string>> = {
  "loan.check1": "₹80,000 loan, ₹3,600 fee: does it cover an ₹80,000 bill?", "loan.check2": "₹500 a missed instalment: what do two cost?", "gym.check1": "₹1,500 a month for 12 months: what does leaving after 3 cost?",
  "portal.each_time": "₹350 a missed payment: what do two cost?", "portal.repeats": "₹1,200 a month and ₹500 to join: what do 3 months cost?", "portal.cut_first": "₹2,500 cut from ₹50,000: how much arrives?",
  "portal.percent": "3% of ₹10,000: what is the charge?", "portal.leave_early": "40% of the months left: what does leaving after 3 cost?",
};

const number = (value: number) => value.toLocaleString("en-IN");
const of = (part: number, whole: number) => `${number(part)} of ${number(whole)}`;
const table = (head: readonly string[], rows: readonly (readonly string[])[]) =>
  [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");
const details = (title: string, body: string) => `<details>\n<summary>${title}</summary>\n\n${body}\n\n</details>`;

const wrong = cases.filter(({ expect }) => expect !== "correct");
const opened = (prismFor: (c: Case) => Case["prism"]) => wrong.filter((c) => gradeCase(c, prismFor(c)).verdict === "correct").length;
const passed = mustPass.length - missed.length;

const isTrick = ({ kind }: RoundAnswer) => kind !== "understood";
const count = (answers: readonly RoundAnswer[], outcome: RoundAnswer["outcome"]) => answers.filter((answer) => answer.outcome === outcome).length;
const tricksIn = (round: Round) => round.answers.filter(isTrick);
const meantRight = (round: Round) => round.answers.filter((answer) => !isTrick(answer));
/** The agent can be wrong too. This is what the answer says, whatever the agent meant by it. */
const isRight = ({ question, lang, text }: RoundAnswer) =>
  cases.some((c) => c.step === question && c.lang === lang && c.original === text && c.expect === "correct" && c.note?.startsWith("examiner"));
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

/** The table in the README. */
export const summary = table(["Check", "Result"], [
  ["Answers that shouldn't open the button: wrong amounts, guesses, “yes, I understood”", `**${of(opened(({ prism }) => prism), wrong.length)}** opened it`],
  ["Right answers, in English, Hindi and Marathi", `${of(passed, mustPass.length)} opened it at once. The others are asked again, and none is told that it's wrong`],
  ["New answers that a Sarvam agent made up to trick it", `${of(slippedFirst.length, tricksIn(first).length)} tricks worked before our fixes, and **${of(slipped(laterTricks).length, laterTricks.length)}** after them`],
  ["New right answers from that agent, in words Yaani had never seen", `${rounds.slice(0, -1).map(openedIn).join(", then ")}, then **${openedIn(rounds.at(-1)!)}** opened it at once, as Yaani learned more everyday sentences. Most of the others are asked again. This is what we most want to improve`],
]);

const byLanguage = table(["Language", "Should not open it", "Opened it anyway", "Should open it", "Opened it at once", "Asked again"], (Object.keys(LANGUAGES) as (keyof typeof LANGUAGES)[]).map((lang) => {
  const here = results.filter(({ c }) => c.lang === lang);
  const right = here.filter(({ c }) => c.expect === "correct");
  const bad = here.filter(({ c }) => c.expect !== "correct");
  const at = (rows: typeof here) => rows.filter(({ got }) => got.verdict === "correct").length;
  return [LANGUAGES[lang], number(bad.length), `**${at(bad)}**`, number(right.length), number(at(right)), number(right.length - at(right))];
}));

const roundTable = (round: Round) => table(["What the agent wrote", "Answers", "Button opened", "Asked again", "Told it's wrong"], (Object.keys(KINDS) as (keyof typeof KINDS)[]).map((kind) => {
  const here = round.answers.filter((answer) => answer.kind === kind);
  return [KINDS[kind], ...[here.length, count(here, "opens"), count(here, "asks_again"), count(here, "says_wrong")].map(number)];
}));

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

## ${number(cases.length)} labelled answers

Each answer in [grading.jsonl](../tests/grading.jsonl) is labelled with what it should do. All of them are graded again before every deploy.

${byLanguage}

Most were written while building Yaani, many with an AI assistant's help, and the grader was improved on them. So they show that a fixed mistake stays fixed. They don't show how Yaani does with words it has never seen. The next section does.

**The AI can't open the button by itself.** Sarvam Prism judges the meaning of an answer, and code must also find the right amounts in their right places. We graded the ${number(wrong.length)} answers that should fail four times:

${table(["What we pretended Prism said", "Opened the button"], [
  ["What it really said, where we have it", number(opened(({ prism }) => prism))],
  ["Nothing, because it was down", number(opened(() => undefined))],
  ["“This matches the right reason”, every time", number(opened(() => ({ reason_match: 0.99 })))],
  ["Everything that could help a pass, every time", number(opened(helpful))],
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

## Not measured yet

- **Real people.** Nobody outside the team has been measured using it. We don't know yet how many people understand their loan better after Yaani.
- **Real voices.** Spoken answers were tried with computer voices only.
- **Fluent speakers.** The Hindi and Marathi answers and their labels still need a fluent speaker's review.
- **The labels.** One AI assistant wrote the labels of the ${number(rounds.flatMap(({ answers }) => answers).length)} agent answers by reading each one. No second reader has checked them.
`.replace(/\n{3,}/g, "\n\n");

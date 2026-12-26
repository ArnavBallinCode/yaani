// Says saved answers aloud with Bulbul, hears them with Saaras and grades them, the way the live site does with a person's
// voice. Saves what was heard in tests/spoken.json, so that later code can be tried on the same words for free.
// Usage: node --env-file=.env scripts/say-answers.mjs [--spend]
// Without --spend it only shows what it would say and about how many rupees that would cost.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";

const FILE = "tests/spoken.json";
const AT_ONCE = 4;
const QUESTIONS = ["loan.check1", "loan.check2", "gym.check1"];
/** How many of each, for one question in one language. The first in the file are taken, so nobody picks the easy ones. */
const EACH = { understood: 4, mistaken: 1, unproven: 1 };
/** None of these is the voice that asks Yaani's questions. */
const VOICES = {
  en: ["neha_en_customer", "dev_en_conversational", "zarina_en_conversation"],
  hi: ["tarun_hi_conversational", "shreya_hi_conversational", "aditya_hi_conversational"],
  mr: ["soham_mr_narration", "neha_mr_narration"],
};
const RUPEES_A_LETTER = 2 / 1_000;
const RUPEES_A_SECOND = 0.49 / 60;
const LETTERS_A_SECOND = 11;

const vite = await createServer({ configFile: false, resolve: { alias: { "@": `${process.cwd()}/apps/yaani`, "@yaani/core/server": `${process.cwd()}/packages/core/src/server.ts`, "@yaani/core": `${process.cwd()}/packages/core/src/index.ts` } }, server: { middlewareMode: true, hmr: false, watch: null }, logLevel: "error" });
const load = (path) => vite.ssrLoadModule(path);
const { gradeSaid } = await load("/apps/yaani/lib/engine.ts");
const { outcomeOf } = await load("/apps/yaani/lib/examiner.ts");
const { createSarvam } = await load("/apps/yaani/lib/sarvam.ts");
const { EXAMINED } = await load("/tests/examined.ts");
const { today } = await load("/tests/rounds.ts");

const labelled = readFileSync("tests/grading.jsonl", "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line));
const isRight = ({ question, lang, text }) => labelled.some((c) => c.step === question && c.lang === lang && c.original === text && c.expect === "correct");
const saved = today.flatMap(({ answers }) => answers).filter((answer, i, all) => all.findIndex((other) => other.text === answer.text && other.question === answer.question) === i);
const chosen = QUESTIONS.flatMap((question) => Object.keys(VOICES).flatMap((lang) => Object.entries(EACH).flatMap(([kind, count]) => saved
  .filter((answer) => answer.question === question && answer.lang === lang && answer.kind === kind)
  // A right answer is one that opens the button when it is typed. This test is about what the voice adds.
  .filter((answer) => kind !== "understood" || (answer.outcome === "opens" && isRight(answer)))
  .slice(0, count))));
const lines = chosen.map(({ question, lang, kind, text }, i) => ({ question, lang, kind, text, voice: VOICES[lang][i % VOICES[lang].length] }));

const letters = lines.reduce((sum, { text }) => sum + text.length, 0);
// Saaras hears each one twice: once as it was said, and once in English.
const cost = letters * RUPEES_A_LETTER + (letters / LETTERS_A_SECOND) * 2 * RUPEES_A_SECOND;
console.log(`${lines.length} answers, ${letters} letters, about ₹${cost.toFixed(1)}`);
if (!process.argv.includes("--spend")) {
  for (const { question, lang, kind, voice, text } of lines) console.log(`${question} ${lang} ${kind} (${voice}): ${text}`);
  await vite.close();
  process.exit();
}
if (existsSync(FILE)) throw new Error(`${FILE} is there already. Delete it first if you want to pay for a new one.`);

const key = process.env.SARVAM_API_KEY;
const sarvam = createSarvam({ key });
async function sayAloud({ text, lang, voice }) {
  const response = await fetch("https://api.sarvam.ai/text-to-speech", {
    method: "POST", headers: { "api-subscription-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text, target_language_code: `${lang}-IN`, model: "bulbul:v4-flash", speaker: voice, output_audio_codec: "wav", speech_sample_rate: 24000 }),
  });
  if (!response.ok) throw new Error(`Bulbul: ${response.status}`);
  return new Blob([Buffer.from((await response.json()).audios[0], "base64")], { type: "audio/wav" });
}

const heard = [];
const queue = lines.map((line, order) => ({ ...line, order }));
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let line; (line = queue.shift()); ) {
    const { question, lang, order, ...rest } = line;
    try {
      const { original, english } = await sarvam.transcribe(await sayAloud(line), lang);
      const { doc, step } = EXAMINED[question];
      const second = lang === "en" ? null : english;
      const { result, prism } = await gradeSaid(doc, { question: step.first, version: "first", isFollowUp: false, original, lang }, second, sarvam);
      heard.push({ order, question, lang, ...rest, heard: original, ...(second ? { english: second } : {}), outcome: outcomeOf(result.verdict), ...(prism ? { prism: Object.fromEntries(Object.entries(prism).map(([label, score]) => [label, Math.round(score * 1000) / 1000])) } : {}) });
    } catch (error) {
      console.log(`${question} ${lang}: ${error.message}`);
    }
  }
}));
await vite.close();

const answers = heard.sort((a, b) => a.order - b.order).map(({ order, ...answer }) => answer);
writeFileSync(FILE, `{"date": "${new Date().toISOString().slice(0, 10)}", "answers": [\n${answers.map((answer) => `  ${JSON.stringify(answer)}`).join(",\n")}\n]}\n`);
const table = {};
for (const { kind, outcome } of answers) (table[kind] ??= { opens: 0, asks_again: 0, says_wrong: 0 })[outcome]++;
console.table(table);
for (const { question, lang, kind, text, heard: words, outcome } of answers) if ((kind === "understood") !== (outcome === "opens")) console.log(`${outcome} | ${question} ${lang} ${kind} | said: ${text} | heard: ${words}`);

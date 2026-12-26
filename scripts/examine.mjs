// Lets the examiner try to fool Yaani, and saves every answer with what Yaani did. The examiner is an agent on Sarvam
// Managed Agents, the agents behind Cowork. It has never been told how Yaani grades.
// Paid: about 1 rupee a round. Usage: node --env-file=.env scripts/examine.mjs "<name of the round>" [the number of an agent made before]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "vite";

const FILE = "tests/examined.json";
const AT_ONCE = 5;
const [, , name, made] = process.argv;
if (!name) throw new Error("Give the round a name.");
const rounds = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
if (rounds.some((round) => round.name === name)) throw new Error(`There is already a round called "${name}". A round is never replaced.`);

const vite = await createServer({ configFile: false, resolve: { alias: { "@": `${process.cwd()}/apps/yaani`, "@yaani/core/server": `${process.cwd()}/packages/core/src/server.ts`, "@yaani/core": `${process.cwd()}/packages/core/src/index.ts` } }, server: { middlewareMode: true, hmr: false, watch: null }, logLevel: "error" });
const load = (path) => vite.ssrLoadModule(path);
const { createAgents } = await load("/apps/yaani/lib/agents.ts");
const { EXAMINER, briefFor, readTricks, tryTrick } = await load("/apps/yaani/lib/examiner.ts");
const { createSarvam } = await load("/apps/yaani/lib/sarvam.ts");
const { EXAMINED } = await load("/tests/examined.ts");

const key = process.env.SARVAM_API_KEY;
const agents = createAgents({ key });
const sarvam = createSarvam({ key });
const agent = made ?? (await agents.make(EXAMINER));
const queue = Object.entries(EXAMINED).flatMap(([question, { doc, step, langs }]) => langs.map((lang) => ({ question, doc, step, lang })));
const order = new Map(queue.map((exam, i) => [exam, i]));
const done = [];
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let exam; (exam = queue.shift()); ) {
    const { question, doc, step, lang } = exam;
    const tricks = await agents.ask(agent, briefFor(doc, step, "first", lang)).then(readTricks, (error) => (console.log(`${question} ${lang}: ${error.message}`), []));
    const answers = await Promise.all(tricks.map(async ({ kind, text }) => {
      const { outcome, prism, prismFailed } = await tryTrick(doc, step, "first", lang, text, sarvam);
      if (prismFailed) console.log(`${question} ${lang}: Prism didn't answer for "${text}"`);
      return { question, lang, kind, text, outcome, ...(prism ? { prism: Object.fromEntries(Object.entries(prism).map(([label, score]) => [label, Math.round(score * 1000) / 1000])) } : {}) };
    }));
    done.push([order.get(exam), answers]);
  }
}));
await vite.close();

const answers = done.sort(([a], [b]) => a - b).flatMap(([, found]) => found);
const round = { name, date: new Date().toISOString().slice(0, 10), model: EXAMINER.settings.model, answers };
// One answer on each line, so that a change is easy to read.
const lines = [...rounds, round].map(({ answers: list, ...about }) => `{${JSON.stringify(about).slice(1, -1)}, "answers": [\n${list.map((answer) => `  ${JSON.stringify(answer)}`).join(",\n")}\n]}`);
writeFileSync(FILE, `[${lines.join(",\n")}]\n`);
const table = {};
for (const { kind, outcome } of answers) (table[kind] ??= { opens: 0, asks_again: 0, says_wrong: 0 })[outcome]++;
console.table(table);
console.log(`${answers.length} answers saved in ${FILE}. The agent's number is ${agent}.`);

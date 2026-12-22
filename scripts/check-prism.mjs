// Runs the labelled answers for yes/no questions through the real Prism and reports what passes.
// Usage: node --env-file=.env scripts/check-prism.mjs [how many]
import { readFile } from "node:fs/promises";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, resolve: { alias: { "@": `${process.cwd()}/apps/yaani` } }, server: { middlewareMode: true, hmr: false, watch: null }, logLevel: "error" });
const load = (path) => vite.ssrLoadModule(path);
const { serverFixtures, commonScripts } = await load("/packages/core/src/server.ts");
const { gradeBoth } = await load("/apps/yaani/lib/engine.ts");
const { createSarvam } = await load("/apps/yaani/lib/sarvam.ts");
const sarvam = createSarvam({ key: process.env.SARVAM_API_KEY });

const rows = (await readFile("tests/grading.jsonl", "utf8")).split("\n").filter((line) => line.trim()).map((line) => JSON.parse(line)).filter((row) => row.step !== "loan.check2" && row.ask !== "outage");
const size = Number(process.argv[2] ?? 180);
const every = Math.max(1, Math.floor(rows.length / size));
const queue = rows.filter((_, i) => i % every === 0);
const totals = { right: 0, rightPassed: 0, wrong: 0, wrongPassed: 0, failed: 0 };
const notes = [];
const failures = {};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let row; (row = queue.shift()); ) {
    const fixture = serverFixtures[row.step.startsWith("gym") ? "dumroo-gym-v1" : "udaan-loan-v1"];
    const version = row.version ?? "first";
    const check = fixture.steps.find(({ id }) => id === "check1")[version];
    const question = row.ask === "followUp" ? check.followUp : check;
    const text = fixture.scripts[question.question].text[row.lang] ?? commonScripts.unclear.text.en;
    let prism = null;
    try { prism = await sarvam.judge({ question: text, answer: row.original, rubric: question.rubric }); } catch (error) { totals.failed++; failures[error.message] = (failures[error.message] ?? 0) + 1; await pause(2000); continue; }
    await pause(700);
    const input = { question, version, isFollowUp: row.ask === "followUp", original: row.original, lang: row.lang };
    const passed = gradeBoth({ ...input, prism }, row.english ?? null).verdict === "correct";
    const withoutPrism = gradeBoth(input, row.english ?? null).verdict === "correct";
    const isRight = row.expect === "correct";
    totals[isRight ? "right" : "wrong"]++;
    if (passed) totals[isRight ? "rightPassed" : "wrongPassed"]++;
    if (passed && !isRight) notes.push(["WRONG PASS", row.original, row.expect]);
    if (!passed && isRight && withoutPrism) notes.push(["Prism blocked", row.original, JSON.stringify(Object.fromEntries(Object.entries(prism ?? {}).filter(([, p]) => p > 0.5)))]);
  }
}));
console.log(totals, failures);
for (const note of notes) console.log(note.join(" | "));
await vite.close();

// Asks a chatbot alone about every answer that was new to Yaani, once each, and saves what it decided. See tests/chatbot.ts.
// Paid: about 50 rupees, and two hours, because it leaves the live site half of the questions that Sarvam allows in a minute. If it stops, run it again. Usage: node --env-file=.env scripts/ask-chatbot.mjs
// "--try 60" asks about that many older answers instead and saves nothing. The instructions were written with those.
import { createHash } from "node:crypto";
import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const AT_ONCE = 8;
/** Sarvam allows 60 for the whole account, and the live site needs its share. */
const A_MINUTE = 30;
const RUPEES = { prompt_tokens: 10 / 1e6, completion_tokens: 25 / 1e6 };
const TRY_AGAIN = [429, 500, 502, 503, 504];
const trying = process.argv.indexOf("--try");

const vite = await createServer({ configFile: false, resolve: { alias: { "@": `${process.cwd()}/apps/yaani`, "@yaani/core/server": `${process.cwd()}/packages/core/src/server.ts`, "@yaani/core": `${process.cwd()}/packages/core/src/index.ts` } }, server: { middlewareMode: true, hmr: false, watch: null }, logLevel: "error" });
const { CHATBOTS, FILE, INSTRUCTIONS, chatbotAnswers, messageFor, newAnswers, olderAnswers } = await vite.ssrLoadModule("/tests/chatbot.ts");
await vite.close();

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let free = Date.now();
/** Waits for this question's turn. */
const turn = () => {
  free = Math.max(free, Date.now()) + 60_000 / A_MINUTE;
  return wait(free - Date.now());
};
let rupees = 0;
const seconds = { quick: [], thinking: [] };
async function decide(name, answer) {
  const model = CHATBOTS[name];
  for (let attempt = 0; ; attempt++) {
    await turn();
    const from = performance.now();
    const response = await fetch("https://api.sarvam.ai/v2/chat/completions", {
      method: "POST", headers: { "api-subscription-key": process.env.SARVAM_API_KEY, "content-type": "application/json" }, signal: AbortSignal.timeout(120_000),
      body: JSON.stringify({ model, temperature: 0, max_tokens: 6_000, messages: [{ role: "system", content: INSTRUCTIONS }, { role: "user", content: messageFor(answer) }] }),
    }).catch(() => null);
    if (response?.ok) {
      const { choices, usage } = await response.json();
      seconds[name].push((performance.now() - from) / 1_000);
      for (const [kind, price] of Object.entries(RUPEES)) rupees += (usage?.[kind] ?? 0) * price;
      const found = [...String(choices?.[0]?.message?.content ?? "").matchAll(/"decision"\s*:\s*"(understood|not_yet)"/g)];
      if (!found.length && trying > 0) console.log("no decision:", JSON.stringify(choices?.[0]).slice(0, 700));
      return found.at(-1)?.[1] ?? "unreadable";
    }
    if (attempt === 5 || (response && !TRY_AGAIN.includes(response.status))) throw new Error(`Sarvam didn't answer: ${response?.status ?? "no connection"}`);
    await wait(5_000 * (attempt + 1));
  }
}

const isSame = (a, b) => ["from", "question", "version", "lang", "text"].every((key) => a[key] === b[key]);
const chosen = trying > 0 ? olderAnswers(Number(process.argv[trying + 1])) : newAnswers.filter((answer) => !chatbotAnswers.some((saved) => isSame(saved, answer)));
// Mixed, so that a part of the answers already says something about each kind.
const queue = chosen.map((answer) => [createHash("sha1").update(answer.text + answer.version).digest("hex"), answer]).sort(([a], [b]) => (a < b ? -1 : 1)).map(([, answer]) => answer);
const counts = {};
await Promise.all(Array.from({ length: AT_ONCE }, async () => {
  for (let answer; (answer = queue.shift()); ) {
    const [quick, thinking] = await Promise.all([decide("quick", answer), decide("thinking", answer)]);
    if (trying < 0) appendFileSync(fileURLToPath(FILE), `${JSON.stringify({ ...answer, quick, thinking })}\n`);
    for (const [name, decision] of Object.entries({ quick, thinking })) {
      const count = `${name}: ${answer.label === "right" ? "right answer" : "not a right answer"}, ${decision}`;
      counts[count] = (counts[count] ?? 0) + 1;
      if (trying > 0 && (decision === "understood") !== (answer.label === "right")) console.log(`${name} ${decision} | ${answer.label} | ${answer.question} ${answer.version} | ${answer.text}`);
    }
  }
}));
console.table(counts);
for (const [name, all] of Object.entries(seconds)) {
  const sorted = [...all].sort((a, b) => a - b);
  console.log(`${name}: half answered within ${sorted[Math.floor(sorted.length / 2)]?.toFixed(1)} s, 19 of 20 within ${sorted[Math.floor(sorted.length * 0.95)]?.toFixed(1)} s`);
}
console.log(`${chosen.length} answers asked about. About ₹${rupees.toFixed(2)}.`);

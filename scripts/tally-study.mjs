// node scripts/tally-study.mjs [--dropouts N] /private/consented/*.json
// Follow docs/STUDY.md. Remove test runs and repeat attempts first. Supply a
// dropout count only with permission. Keep files outside Git and discard after
// tallying. The script reads one export at a time and only prints aggregates.
import { lstatSync, readFileSync } from "node:fs";

const study = "yaani-loans-v2";
const topics = ["credit", "late", "cheaper"];
const outcomes = ["correct", "incorrect", "unsure"];
const count = n => Number.isSafeInteger(n) && n >= 0;
const exact = (item, fields) => item !== null && typeof item === "object" && !Array.isArray(item)
  && Object.keys(item).length === fields.length && fields.every(field => Object.hasOwn(item, field));

function validRound(round) {
  return exact(round, [...topics, "seconds", "assisted", "correct"])
    && typeof round.assisted === "boolean" && count(round.seconds)
    && topics.every(topic => outcomes.includes(round[topic]))
    && round.correct === topics.filter(topic => round[topic] === "correct").length;
}

function validPair(pair) {
  return exact(pair, ["study", "language", "order", "before", "after"])
    && pair.study === study && ["en", "hi", "mr"].includes(pair.language)
    && ["xy", "yx"].includes(pair.order) && validRound(pair.before) && validRound(pair.after);
}

function sheet() {
  return {
    topics: Object.fromEntries(topics.map(topic => [topic, { correct: 0, incorrect: 0, unsure: 0 }])),
    assisted: 0,
    times: [],
  };
}

function summarize({ topics, assisted, times }) {
  times.sort((a, b) => a - b);
  const left = times[Math.floor((times.length - 1) / 2)], right = times[Math.floor(times.length / 2)];
  return { topics, assisted, medianSeconds: left + (right - left) / 2 };
}

function fail(reason) {
  console.error(reason);
  process.exit(1);
}

const paths = process.argv.slice(2);
let dropouts = null;
if (paths[0] === "--dropouts") {
  const value = paths[1];
  if (!/^\d+$/.test(value) || !count(Number(value))) fail("Dropouts must be a nonnegative whole number.");
  dropouts = Number(value);
  paths.splice(0, 2);
}
if (!paths.length) fail("Provide one completed export per consenting volunteer.");

const seen = new Set();
const order = { xy: 0, yx: 0 };
const change = { improved: 0, unchanged: 0, declined: 0 };
const rounds = { before: sheet(), after: sheet() };
let neededHelp = 0;
for (const [index, path] of paths.entries()) {
  let pair;
  try {
    const file = lstatSync(path);
    if (!file.isFile() || file.size > 4096) throw new Error();
    const key = file.dev + ":" + file.ino;
    if (seen.has(key)) fail(`Input ${index + 1} repeats a file. No results produced.`);
    seen.add(key);
    pair = JSON.parse(readFileSync(path, "utf8"));
    if (!validPair(pair)) throw new Error();
  } catch {
    fail(`Input ${index + 1} is unreadable or not a complete ${study} export. No results produced.`);
  }
  order[pair.order]++;
  const delta = pair.after.correct - pair.before.correct;
  change[delta > 0 ? "improved" : delta < 0 ? "declined" : "unchanged"]++;
  if (pair.before.assisted || pair.after.assisted) neededHelp++;
  for (const [phase, sheet] of Object.entries(rounds)) {
    const result = pair[phase];
    for (const topic of topics) sheet.topics[topic][result[topic]]++;
    sheet.assisted += Number(result.assisted);
    sheet.times.push(result.seconds);
  }
}

console.log(JSON.stringify({
  study, completedPairs: paths.length, dropouts, order, unevenOrders: order.xy !== order.yx,
  before: summarize(rounds.before), after: summarize(rounds.after), changeOutOfThree: change,
  neededHelp, independentBoth: paths.length - neededHelp,
  limits: "Counts completed pairs. Downloads cannot establish unique people. Exclude repeat attempts and test runs. Null dropouts means unreported. Do not publish small groups. These results cannot establish cause or actual savings.",
}, null, 2));

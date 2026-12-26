// Turns the lines Sarvam Cowork drafted, plus our edits, into the file the practice page reads. Run: npm run cowork
import { readFileSync, writeFileSync } from "node:fs";

const LINES = ["greeting", "push1", "push2", "push3", "answer1", "answer2", "answer3"];
const LANGS = ["en", "hi", "mr"];
/** The gaps each line must have. Code fills them, so a line can never carry a figure of its own. */
const GAPS = {
  loan_app: { greeting: ["loan"], answer1: ["fee"], answer2: ["received"], answer3: ["days", "total"] },
  gold: { greeting: ["loan"], answer1: ["months", "total"], answer3: ["days"] },
  phone: { answer1: ["fee"], answer2: ["months", "total"], answer3: ["price"] },
  insurance: { greeting: ["loan"], answer1: ["premium"], answer3: ["received"] },
};
const NUMBER = /[\d०-९%]|\b(?:two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|lakh|crore|percent)\b|हज़ार|हजार|लाख|करोड़|कोटी|प्रतिशत|टक्के/i;
const MAX_WORDS = 24;

/** Cowork's file as a list of [id, text]. */
export function readLines(raw) {
  return raw.split(/\r?\n/).filter((row) => row.trim()).map((row) => {
    const [situation, line, lang, ...text] = row.split("|").map((part) => part.trim());
    return [`${situation}/${line}/${lang}`, text.join("|")];
  });
}

function problemsIn(id, text) {
  const [situation, line, lang] = id.split("/");
  if (!GAPS[situation] || !LINES.includes(line) || !LANGS.includes(lang)) return ["is not a line we asked for"];
  const gaps = [...text.matchAll(/\{([^}]*)\}/g)].map((match) => match[1]).sort().join();
  const words = text.replace(/\{[^}]*\}/g, "");
  return [
    gaps !== (GAPS[situation][line] ?? []).join() && `has the gaps "${gaps}"`,
    NUMBER.test(words) && "has a number of its own",
    /[{}]/.test(words) && "has a broken gap",
    (lang === "en") === /[\u0900-\u097F]/.test(words) && "is in the wrong script",
    text.split(/\s+/).length > MAX_WORDS && "is too long",
    /\b(?:otp|pin|password)\b|ओटीपी|पासवर्ड/i.test(words) && "asks for a secret",
  ].filter(Boolean);
}

/** Every line with our edits in place. Throws when one is missing, repeated or breaks a rule. */
export function buildLines(raw, edits) {
  const rows = readLines(raw);
  const drafted = Object.fromEntries(rows);
  const wanted = Object.keys(GAPS).flatMap((situation) => LINES.flatMap((line) => LANGS.map((lang) => `${situation}/${line}/${lang}`)));
  const final = Object.fromEntries(rows.map(([id, text]) => [id, edits[id]?.text ?? text]));
  const problems = [
    ...(rows.length === Object.keys(drafted).length ? [] : ["a line is there twice"]),
    ...wanted.filter((id) => !final[id]).map((id) => `${id} is missing`),
    ...Object.keys(edits).filter((id) => !(id in drafted) || drafted[id] === edits[id].text).map((id) => `${id} is edited for nothing`),
    ...Object.entries(final).flatMap(([id, text]) => problemsIn(id, text).map((problem) => `${id} ${problem}`)),
  ];
  if (problems.length > 0) throw new Error(problems.join("\n"));
  return Object.fromEntries(Object.keys(GAPS).map((situation) => [situation, Object.fromEntries(LANGS.map((lang) =>
    [lang, Object.fromEntries(LINES.map((line) => [line, final[`${situation}/${line}/${lang}`]]))]))]));
}

if (import.meta.main) {
  const at = (path) => new URL(`../${path}`, import.meta.url);
  const lines = buildLines(readFileSync(at("cowork/practice-lines.txt"), "utf8"), JSON.parse(readFileSync(at("cowork/edits.json"), "utf8")));
  writeFileSync(at("apps/yaani/lib/situation-lines.json"), `${JSON.stringify(lines, null, 2)}\n`);
}

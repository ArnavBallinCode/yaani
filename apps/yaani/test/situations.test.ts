import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import built from "@/lib/situation-lines.json";
import { practiceFor, type Practice } from "@/lib/practices";
import { SITUATIONS, type SituationId } from "@/lib/situations";
import { buildLines, readLines } from "../../../scripts/cowork-lines.mjs";

const LANGS = ["en", "hi", "mr"] as const;
const raw = readFileSync("cowork/practice-lines.txt", "utf8");
const edits = JSON.parse(readFileSync("cowork/edits.json", "utf8"));
const all = SITUATIONS.flatMap((id) => LANGS.map((lang) => [id, lang] as const));
const askedIn = (practice: Practice, line: string) => practice.asks.filter(({ hear }) => hear([line]).asked.length > 0).map(({ id }) => id);

test("the page's lines are Cowork's 84 lines with our listed edits, and nothing else", () => {
  expect(readLines(raw)).toHaveLength(84);
  expect(buildLines(raw, edits)).toEqual(built);
});

test.each([
  ["a figure of its own", (text: string) => text.replace("Shall I start?", "Only ₹500.")],
  ["a missing line", (text: string) => text.split("\n").slice(1).join("\n")],
  ["a cost given away while pushing", (text: string) => text.replace("Everyone is taking", "{fee} is all, everyone is taking")],
  ["a line that appears twice", (text: string) => `${text}${text.split("\n")[0]}\n`],
])("refuses %s", (_name, spoil) => expect(() => buildLines(spoil(raw), edits)).toThrow());

test.each(all)("%s in %s: nothing is given away until it is asked for, and every gap is filled", (id, lang) => {
  const practice = practiceFor(lang, { kind: id });
  expect(practice.asks).toHaveLength(3);
  const hidden = practice.asks.map(({ answer }) => answer);
  expect(new Set(hidden).size).toBe(3);
  for (const text of [practice.greeting, ...hidden]) expect(text).not.toMatch(/[{}]|undefined|NaN/);
  const loan = { loan_app: "₹10,000", gold: "₹60,000", phone: null, insurance: "₹1,00,000" }[id];
  expect(practice.greeting.match(/₹[\d,]*\d/g) ?? []).toEqual(loan ? [loan] : []);
  expect(practice.reply("ok", [])).not.toMatch(/\d/);
});

test.each(all)("%s in %s: the questions we suggest are heard as exactly the question they stand for", (id, lang) => {
  const practice = practiceFor(lang, { kind: id });
  for (const ask of practice.asks) {
    expect(askedIn(practice, ask.example), ask.example).toEqual([ask.id]);
    expect(practice.reply(ask.example, []).startsWith(ask.answer!)).toBe(true);
  }
});

test.each<[SituationId, string, string[]]>([
  ["loan_app", "Is anything deducted?", ["fee"]],
  ["loan_app", "मेरे खाते में कितने पैसे आएँगे?", ["received"]],
  ["gold", "What happens if I miss a payment?", ["missed"]],
  ["gold", "Can you sell my gold?", ["missed"]],
  ["gold", "When do I get my gold back?", ["returned"]],
  ["gold", "How much do I pay back in total?", ["total"]],
  ["gold", "मेरा सोना कब वापस मिलेगा?", ["returned"]],
  ["gold", "अगर किस्त छूट गई तो क्या होगा?", ["missed"]],
  ["gold", "मुझे कितना चुकाना है?", ["total"]],
  ["gold", "अगर मैं नहीं चुका पाया तो?", ["missed"]],
  ["gold", "तुम्ही सोनं विकणार का?", ["missed"]],
  ["gold", "दागिने कधी परत मिळतील?", ["returned"]],
  ["gold", "एकूण किती परतफेड करावी लागेल?", ["total"]],
  ["gold", "हप्ता चुकला तर काय होईल?", ["missed"]],
  ["phone", "What is the price if I pay cash?", ["price"]],
  ["phone", "What's the total price?", ["total"]],
  ["phone", "नकद में कितने का है?", ["price"]],
  ["phone", "रोख किंमत किती?", ["price"]],
  ["phone", "Is there a processing fee?", ["fee"]],
  ["insurance", "How much is the insurance?", ["premium"]],
  ["insurance", "Is insurance compulsory?", ["choice"]],
  ["insurance", "I don't want the insurance.", ["choice"]],
  ["insurance", "Is any fee cut?", ["premium"]],
  ["insurance", "क्या बीमा लेना ज़रूरी है?", ["choice"]],
  ["insurance", "विमा घेणं बंधनकारक आहे का?", ["choice"]],
  ["insurance", "विम्याचे किती पैसे?", ["premium"]],
  ["insurance", "How much will I get after the insurance is cut?", ["received"]],
])("in %s, hears: %s", (id, line, expected) => {
  expect(askedIn(practiceFor("en", { kind: id }), line)).toEqual(expected);
});

test.each(SITUATIONS)("%s: saying yes or being polite finds nothing", (id) => {
  for (const line of ["Yes, I understood.", "Okay, go ahead.", "हाँ, ठीक है।", "हो, चालेल.", "I like this phone.", "धन्यवाद", ""]) {
    expect(askedIn(practiceFor("en", { kind: id }), line), line).toEqual([]);
  }
});

test("the figures in each answer are in the line of the sample terms beside it", () => {
  const figures = (text: string) => text.match(/\d(?:[\d,]*\d)?/g) ?? [];
  for (const id of SITUATIONS) for (const { answer, paper } of practiceFor("en", { kind: id }).asks) {
    for (const figure of figures(answer!)) expect(figures(paper!.lines.join(" ")), answer!).toContain(figure);
  }
});

test("the sums behind the sample terms add up", () => {
  const amount = (id: SituationId, ask: string) => Number(practiceFor("en", { kind: id }).asks.find((one) => one.id === ask)!.answer!.match(/₹([\d,]+)/)![1]!.replaceAll(",", ""));
  expect(amount("loan_app", "fee") + amount("loan_app", "received")).toBe(10_000);
  expect(amount("insurance", "premium") + amount("insurance", "received")).toBe(100_000);
  expect(amount("phone", "total")).toBe(6 * 3_000 + amount("phone", "fee"));
  // "No-cost" has to cost more than paying cash, or there is nothing to find.
  expect(amount("phone", "total")).toBeGreaterThan(amount("phone", "price"));
});

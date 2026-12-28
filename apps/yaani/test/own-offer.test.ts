import { publicDocs } from "@yaani/core";
import { expect, test } from "vitest";
import { ownGreeting, ownReplies, readOffer } from "@/lib/own-offer";
import { ownOfferText } from "@/lib/own-offer-text";
import { agentText } from "@/lib/practice-agent-text";
import { ASKS } from "@/lib/practice-call";
import { practiceFor } from "@/lib/practices";

const PAPER = ["Loan amount: Rs. 50,000", "Amount credited: Rs. 46,900", "EMI: Rs. 4,890.50 for 12 months"];
const offerIn = (...lines: string[]) => readOffer(lines.join("\n"));

test("takes each figure from the paper and keeps the lines that prove it", () => {
  expect(offerIn(...PAPER)).toEqual({
    borrowed: 50_000, instalment: 4_890.5, months: 12,
    facts: {
      fee: { amount: 3_100, sum: "₹50,000 − ₹46,900", lines: [PAPER[0], PAPER[1]] },
      received: { amount: 46_900, lines: [PAPER[1]] },
      total: { amount: 58_686, months: 12, sum: "12 × ₹4,890.50", lines: [PAPER[2]] },
    },
  });
});

test("gives the same answers as the sample when it is handed the sample's own terms", () => {
  const offer = readOffer(publicDocs["udaan-loan-v1"].terms)!;
  expect([offer.borrowed, offer.facts.fee?.amount, offer.facts.received?.amount, offer.facts.total?.amount, offer.facts.total?.months]).toEqual([80_000, 3_600, 76_400, 94_644, 18]);
});

test("shows its working only for a figure that the paper doesn't print itself", () => {
  const { fee, received, total } = offerIn(...PAPER)!.facts;
  expect([fee?.sum, received?.sum, total?.sum]).toEqual(["₹50,000 − ₹46,900", undefined, "12 × ₹4,890.50"]);
});

test("a cost that the paper doesn't show stays unknown, and is never worked out from something else", () => {
  expect(offerIn(PAPER[0]!, PAPER[2]!)?.facts).toMatchObject({ fee: null, received: null });
  expect(offerIn(PAPER[1]!, PAPER[2]!)?.facts.fee).toBeNull();
  expect(offerIn(PAPER[0]!, PAPER[1]!, "EMI: Rs. 4,890")?.facts.total).toBeNull();
  // A percentage or a fee with no amount received isn't enough to say what gets cut.
  expect(offerIn(PAPER[0]!, "Processing fee: 2%", PAPER[2]!)?.facts.fee).toBeNull();
});

test("lines that disagree are not used", () => {
  expect(offerIn(...PAPER, "Amount credited: Rs. 45,000")?.facts).toMatchObject({ fee: null, received: null });
  expect(offerIn("Loan amount: Rs. 40,000", PAPER[1]!, PAPER[2]!)?.facts.fee).toBeNull();
});

test("there is nothing to practise on without one clear cost", () => {
  for (const text of ["", "Hello", "Loan amount: Rs. 50,000", "Interest is 12% a year."]) expect(readOffer(text)).toBeNull();
});

test.each(["en", "hi", "mr"] as const)("in %s, the agent gives a figure only when asked, and dodges what the paper leaves out", (lang) => {
  const full = offerIn(...PAPER)!;
  const partial = offerIn(PAPER[0]!, PAPER[2]!)!;
  const ask = (text: string, offer = full) => practiceFor(lang, { kind: "own", offer }).reply(text, []);
  expect(ask("Is any fee cut?")).toContain("₹3,100");
  expect(ask("How much will I receive?")).toContain("₹46,900");
  expect(ask("How much do I repay in total?")).toMatch(/₹58,686.*12|12.*₹58,686/);
  expect(ask("ok")).not.toMatch(/\d/);
  expect(ownReplies(lang, partial)).toMatchObject({ fee: null, received: null });
  for (const line of ["How much will I receive?", "Is any fee cut, and how much will I receive?"]) expect(agentText[lang].moods.other).toContain(ask(line, partial));
  for (const id of ASKS) expect(ownReplies(lang, full)[id]).not.toMatch(/[{}]/);
});

test.each(["en", "hi", "mr"] as const)("in %s, the greeting names only the amount of the loan", (lang) => {
  expect(ownGreeting(lang, offerIn(...PAPER)!)).toContain("₹50,000");
  expect(ownGreeting(lang, offerIn(...PAPER)!)).not.toMatch(/3,100|46,900|58,686/);
  expect(ownGreeting(lang, offerIn(PAPER[1]!)!)).not.toMatch(/[\d{}]/);
});

test("the made-up example shows all three costs", () => {
  const offer = readOffer(ownOfferText.en.example)!;
  expect(ASKS.every((id) => offer.facts[id])).toBe(true);
});

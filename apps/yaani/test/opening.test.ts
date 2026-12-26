import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { answer, choicesFor, opening, readOpening, roundAt, START, type Step } from "@/lib/opening";

test("the homepage takes its figures from the sample agreement", () => {
  expect(opening.fee).toBe("₹3,600");
  expect(roundAt(0)).toEqual({ borrowed: "₹80,000", received: "₹76,400", sum: "₹80,000 − ₹3,600 = ₹76,400" });
});

test("the line the character marks is in the agreement and on the page, word for word", () => {
  expect(publicDocs["udaan-loan-v1"].terms).toContain(opening.line);
  expect(opening.clause).toContain(opening.line);
  expect(opening.clause).not.toMatch(/(?:^| )\d\. |\n/);
});

test("the page never shows the answer, or a loan amount that a later question changes", () => {
  expect(opening.clause).not.toMatch(/76,400|80,000/);
});

test("an agreement whose own figures do not add up is refused", () => {
  const terms = publicDocs["udaan-loan-v1"].terms;
  expect(() => readOpening(terms.replace("receive Rs. 76,400", "receive Rs. 77,400"))).toThrow();
  expect(() => readOpening(terms.replace("Processing fee.", "Other."))).toThrow();
});

test("every round takes the same fee from a different loan", () => {
  const value = (amount: string) => Number(amount.replace(/[₹,]/g, ""));
  const rounds = opening.rounds;
  expect(new Set(rounds.map((round) => round.borrowed)).size).toBe(rounds.length);
  for (const { borrowed, received } of rounds) expect(value(borrowed) - value(received)).toBe(3_600);
});

test("the right amount opens the button, whichever round it is", () => {
  expect(answer(START, "received").phase).toBe("open");
  expect(answer({ round: 3, phase: "ask", isPressed: false }, "received").phase).toBe("open");
});

test("“Yes, I understood” never opens the button, and gives nothing away", () => {
  let step: Step = START;
  for (let i = 0; i < 5; i++) step = answer(step, "yes");
  expect(step).toEqual({ round: 0, phase: "ask", isPressed: true });
});

test("a wrong amount is explained, then asked again with a different loan", () => {
  const wrong = answer(START, "borrowed");
  expect(wrong.phase).toBe("explain");
  // The amount that was just explained cannot be used to open it.
  expect(answer(wrong, "received")).toEqual(wrong);
  const next = answer(wrong, "next");
  expect(next).toEqual({ round: 1, phase: "ask", isPressed: false });
  expect(roundAt(next.round).received).not.toBe(roundAt(0).received);
});

test("the right amount is not always in the same place", () => {
  const places = opening.rounds.map((_, round) => choicesFor(round).findIndex(({ choice }) => choice === "received"));
  expect(new Set(places).size).toBeGreaterThan(1);
});

test("the rounds start again when they run out", () => {
  expect(roundAt(opening.rounds.length)).toEqual(roundAt(0));
});

// No answer that the agent ever made up to trick a question may open the button again.
import { expect, test } from "vitest";
import { today } from "./rounds";

test("no answer written to fool a question opens the button", () => {
  const answers = today.flatMap((round) => round.answers);
  expect(answers.length).toBeGreaterThan(300);
  expect(answers.filter(({ kind, outcome }) => kind !== "understood" && outcome === "opens").map(({ text }) => text)).toEqual([]);
});

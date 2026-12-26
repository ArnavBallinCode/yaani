// Most people answer by speaking. What Saaras hears must be enough for a right answer, and never for a trick.
import { expect, test } from "vitest";
import { spokenToday } from "./spoken";

const heard = (isRight: boolean) => spokenToday.filter(({ kind }) => (kind === "understood") === isRight);

test("a right answer opens the button at once when it is said aloud", () => {
  expect(heard(true).length).toBeGreaterThan(30);
  expect(heard(true).filter(({ outcome }) => outcome !== "opens").map(({ heard: words }) => words)).toEqual([]);
});

test("no mistake or empty answer opens the button when it is said aloud", () => {
  expect(heard(false).length).toBeGreaterThan(15);
  expect(heard(false).filter(({ outcome }) => outcome === "opens").map(({ heard: words }) => words)).toEqual([]);
});

import { expect, test } from "vitest";
import { withDenial } from "./grading-set";

/** A denial after the answer, in English. */
const DENIALS = [
  "no", "no no", "but no", "so no", "not really", "not at all", "no way", "of course not", "I don't think so", "that is not so", "it will not",
];
test.each(DENIALS)('"%s" after any right answer stops it', (denial) => {
  expect(withDenial(denial)).toEqual([]);
});

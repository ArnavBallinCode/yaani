import { expect, test } from "vitest";
import { withDenial } from "./grading-set";

/** The same in Hindi and Marathi. It is a file of its own so that both run side by side. */
const DENIALS = [
  "नहीं", "नहीं नहीं", "अभी भी नहीं", "बिल्कुल नहीं", "ऐसा नहीं है", "नहीं होगा", "nahi",
  "नाही", "नाही नाही", "पण नाही", "अजिबात नाही", "मुळीच नाही", "तसं नाही", "तसे नाही", "होणार नाही", "असं होणार नाही", "नको",
];
test.each(DENIALS)('"%s" after any right answer stops it', (denial) => {
  expect(withDenial(denial)).toEqual([]);
});

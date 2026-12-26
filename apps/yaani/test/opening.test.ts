import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { opening, readOpening, replyTo } from "@/lib/opening";

test("the homepage takes its figures from the sample agreement", () => {
  expect(opening.borrowed).toBe("₹80,000");
  expect(opening.fee).toBe("₹3,600");
  expect(opening.received).toBe("₹76,400");
  expect(opening.sum).toBe("₹80,000 − ₹3,600 = ₹76,400");
});

test("the line the character marks is in the agreement and on the page, word for word", () => {
  expect(publicDocs["udaan-loan-v1"].terms).toContain(opening.line);
  expect(opening.clause).toContain(opening.line);
  expect(opening.clause).not.toMatch(/(?:^| )\d\. |\n/);
});

test("an agreement whose own figures do not add up is refused", () => {
  const terms = publicDocs["udaan-loan-v1"].terms;
  expect(() => readOpening(terms.replace("receive Rs. 76,400", "receive Rs. 77,400"))).toThrow();
  expect(() => readOpening(terms.replace("Processing fee.", "Other."))).toThrow();
});

test("each guess gets its own reply, and only the right amount is called right", () => {
  expect(replyTo("received")).toMatch(/^That's right\./);
  expect(replyTo("borrowed")).not.toMatch(/right/i);
  expect(replyTo("unsure")).not.toMatch(/right/i);
  for (const guess of ["received", "borrowed", "unsure"] as const) expect(replyTo(guess)).toContain("₹3,600");
});

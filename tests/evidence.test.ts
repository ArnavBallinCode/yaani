// The published results must be what the code gives. `npm run evidence` writes them again.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { evidence, summary } from "./evidence";

test("docs/EVIDENCE.md says what the code does", async () => {
  await expect(evidence).toMatchFileSnapshot("../docs/EVIDENCE.md");
});

test("the README gives the same results", async () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const block = /(<!-- results: written by npm run evidence -->\n)[\s\S]*?(<!-- end of results -->)/;
  expect(readme).toMatch(block);
  await expect(readme.replace(block, (_, start: string, end: string) => `${start}${summary}\n${end}`)).toMatchFileSnapshot("../README.md");
});

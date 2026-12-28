// The published results must be what the code gives. `npm run evidence` writes them again.
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { chatbotRow, evidence, summary } from "./evidence";

test("docs/EVIDENCE.md says what the code does", async () => {
  await expect(evidence).toMatchFileSnapshot("../docs/EVIDENCE.md");
});

test("the README gives the same results", async () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const block = /(<!-- results: written by npm run evidence -->\n)[\s\S]*?(<!-- end of results -->)/;
  const row = /^\| \*\*Why not just ask a chatbot\?\*\* \|.*$/m;
  expect(readme).toMatch(block);
  expect(readme).toMatch(row);
  const written = readme.replace(block, (_, start: string, end: string) => `${start}${summary}\n${end}`).replace(row, () => chatbotRow);
  await expect(written).toMatchFileSnapshot("../README.md");
});

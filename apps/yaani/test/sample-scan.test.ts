import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { extractText, getDocumentProxy } from "unpdf";
import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { scanAction } from "@/lib/read-text";
import { READ_LANGS, SCRIPTS } from "@/lib/summary-view";

const bytes = (ext: string) => readFileSync(new URL("../public/examples/fictional-loan." + ext, import.meta.url));

test("the offered scan is the exact image used to check Document AI", () => {
  expect(createHash("sha256").update(bytes("png")).digest("hex")).toBe("56cc9f19f2d3bc1ec814f97823a44370f86a17dfdaad0ba4e1f32d48d13783f6");
});

test("the printable original includes every clause of the same fictional agreement", async () => {
  const agreement = publicDocs["udaan-loan-v1"];
  expect(agreement.fictional).toBe(true);
  const pdf = await getDocumentProxy(new Uint8Array(bytes("pdf")));
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  expect(totalPages).toBe(1);
  expect(text).toContain(agreement.company);
  expect(text).toMatch(/fictional example/i);
  expect(text.replace(/\s+/g, "")).toContain(agreement.terms.replace(/\s+/g, ""));
});

test.each(READ_LANGS)("the scan button names the provider in %s", lang => {
  expect(scanAction[lang]).toMatch(SCRIPTS[lang]);
  expect(scanAction[lang]).toContain("Sarvam");
});

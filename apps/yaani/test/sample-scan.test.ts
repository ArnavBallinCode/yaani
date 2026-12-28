import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { extractText, getDocumentProxy } from "unpdf";
import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { scanAction } from "@/lib/read-text";
import { hasVoice, isMore, READ_LANGS, SCRIPTS } from "@/lib/summary-view";
import readings from "../../../tests/reader/availability.json";
import scan from "../../../tests/reader/scan.json";

const bytes = (ext: string) => readFileSync(new URL("../public/examples/fictional-loan." + ext, import.meta.url));

test("the offered scan is the exact image used to check Document AI", () => {
  expect(createHash("sha256").update(bytes("png")).digest("hex")).toBe(scan.image);
});

test("the two one-point observations used the same selection rule and clause", () => {
  expect(readings).toHaveLength(2);
  for (const run of readings) {
    expect(run.languages.map(row => row.lang)).toEqual(READ_LANGS);
    expect(run.clause).toBe(2);
    expect(run.selection).toBe(readings[0]!.selection);
  }
  expect(readings.map(run => run.languages.filter(row => row.accepted).length)).toEqual([6, 14]);
});

test("the published scan counts each point once per language, including the missing line", () => {
  expect(scan.matched).toBe(publicDocs["udaan-loan-v1"].terms.split("\n").length);
  expect(scan.quotes).toBe(scan.points);
  expect(scan.languages.map(row => row.lang)).toEqual(READ_LANGS);
  for (const [i, lang] of READ_LANGS.entries()) {
    const row = scan.languages[i]!;
    expect(row.accepted).toBe(scan.points - Number(lang === "hi"));
    expect(row.audio).toBe(hasVoice(lang) ? "returned" : "text-only");
    if (isMore(lang)) expect(row.mayura! + row.formal!).toBe(row.accepted);
  }
  const recovered = scan.languages.filter(row => row.mayura !== undefined && !["as", "mai", "ur"].includes(row.lang));
  expect(recovered.reduce((sum, row) => sum + row.formal!, 0)).toBe(24);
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

test("the full demo PDF keeps the complete loan schedule in order", async () => {
  const bytes = readFileSync(new URL("../public/udaan-agreement.pdf", import.meta.url));
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  expect(totalPages).toBeGreaterThan(1);
  expect(text).toMatch(/fictional sample/i);
  expect(text).toContain("End of agreement");
  expect(text.replace(/UDAAN SAMPLE FINANCE[^/]+\/\s*\d+ of \d+/g, "").replace(/\s+/g, ""))
    .toContain(publicDocs["udaan-loan-v1"].terms.replace(/\s+/g, ""));
});

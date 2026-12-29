import { statSync } from "node:fs";
import { expect, test } from "vitest";
import { publicDocs } from "@yaani/core";
import { GET as report } from "../app/evidence.json/route";
import { GET as guide } from "../app/llms.txt/route";
import sitemap from "../app/sitemap";
import robots from "../app/robots";
import { origin, preview } from "@/lib/discovery";
import current from "../app/benchmarks/current.json";

test("the plain text index covers every public sitemap URL and omits personal routes", async () => {
  const text = await guide().text();
  const urls = sitemap().map(row => row.url);
  expect(robots().sitemap).toBe(origin + "/sitemap.xml");
  expect(new Set(urls).size).toBe(urls.length);
  expect(urls).toContain(origin + "/benchmarks");
  for (const url of urls) {
    expect(url).not.toMatch(/\/(?:api|r|try|portal|widget|summary|demo\/agreement)(?:\/|$)|[?#]/);
    expect(text).toContain("](" + url + ")");
  }
});

test("public figures match the agreement and saved typed regression totals", async () => {
  const { sample, results } = await report().json();
  expect(publicDocs["udaan-loan-v1"].terms).toContain(sample.quote);
  expect(sample.approved - sample.deducted).toBe(sample.deposited);
  for (const [row, published] of [[current.combined, results.offlineTyped], [current.wording, results.revisedWording]]) {
    expect(published).toEqual({
      correctReplies: row.positive, acceptedImmediately: row.passed,
      wrongOrUncertainReplies: row.negative, falsePasses: row.unsafe,
    });
  }
});

test("community recordings and captions are discoverable separately from the policy test", async () => {
  const { community, field } = await report().json();
  expect(community.url).toBe(origin + "/film/community");
  expect(community.captions).toBe(origin + "/yaani-community.en.vtt");
  expect(community.url).not.toBe(field.url);
  expect(sitemap().map(row => row.url)).toContain(community.url);
});

test("the picture a chat shows for a shared link is there, and light enough for WhatsApp", () => {
  const pictures = [preview.images].flat();
  expect(pictures).toHaveLength(1);
  expect(statSync(new URL("../public" + String(pictures[0]), import.meta.url)).size).toBeLessThan(600_000);
});

test("the comparison is linked, reproducible and separate from the current regression suite", async () => {
  const { results } = await report().json();
  const saved = results.firstDecisions;
  expect(saved.url).toBe(origin + "/benchmarks#comparison");
  expect(await guide().text()).toContain("](" + saved.url + ")");
  expect(saved.correctReplies + saved.insufficientReplies).toBe(1654);
  expect(saved.limits).toContain("AI-generated");
  expect(saved.data).toMatch(/\/tests\/chatbot.jsonl$/);
  expect(saved.reproduction).toContain("tests/chatbot.test.ts");
});

import { getStore } from "@netlify/blobs";
import { afterEach, expect, it, vi } from "vitest";
import { fetchForBlobs } from "@/lib/store";

afterEach(() => vi.unstubAllGlobals());

/** Next.js replies with one half of a copied body, whose `cancel` waits for the other half. */
const likeNext = (body: string | null, status: number, headers?: HeadersInit) => {
  const response = new Response(body, { status, headers });
  response.clone();
  return response;
};
const blobs = () => getStore({ name: "t", siteID: "s", token: "t", edgeURL: "https://e.test", uncachedEdgeURL: "https://u.test", consistency: "strong", fetch: fetchForBlobs });

it("finds nothing for a missing key, instead of waiting forever", async () => {
  vi.stubGlobal("fetch", async () => likeNext("not found", 404));
  expect(await blobs().getWithMetadata("missing", { type: "json" })).toBeNull();
}, 2000);

it("reads a value and its version", async () => {
  vi.stubGlobal("fetch", async () => likeNext("5", 200, { etag: '"v1"' }));
  expect(await blobs().getWithMetadata("here", { type: "json" })).toMatchObject({ data: 5, etag: '"v1"' });
});

it("reports a lost race as not written", async () => {
  vi.stubGlobal("fetch", async () => likeNext("", 412));
  expect(await blobs().setJSON("here", 1, { onlyIfNew: true })).toMatchObject({ modified: false });
}, 2000);

import { expect, test } from "vitest";
import { MAX_PAPER, readPaper } from "@/lib/paper";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import type { Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0, 1]);
const failsWith = (code: string) => expect.objectContaining({ code });
function setup(read: () => Promise<string>) {
  const sent: string[] = [];
  const sarvam = { read: async (file: Blob, name: string) => (sent.push(`${name} ${file.type}`), read()) } as unknown as Sarvam;
  return { sent, deps: { db: memoryStore(), sarvam, now: Date.now } satisfies Deps };
}

test("reads a photo and joins broken lines", async () => {
  const { deps, sent } = setup(async () => "A fee of Rs. 500 is\npayable every month.");
  expect(await readPaper(deps, JPEG)).toEqual({ text: "A fee of Rs. 500 is payable every month." });
  expect(sent).toEqual(["paper.jpg image/jpeg"]);
});
test("refuses other files and big ones before sending anything", async () => {
  const { deps, sent } = setup(async () => "text");
  await expect(readPaper(deps, new TextEncoder().encode("GIF89a"))).rejects.toEqual(failsWith("bad_file"));
  await expect(readPaper(deps, new Uint8Array(MAX_PAPER + 1).fill(0xff))).rejects.toEqual(failsWith("bad_file"));
  await expect(readPaper(deps, new Uint8Array())).rejects.toEqual(failsWith("bad_file"));
  expect(sent).toEqual([]);
});
test("says so when a photo has no words, and when reading fails", async () => {
  await expect(readPaper(setup(async () => "Rs 5 12").deps, JPEG)).rejects.toEqual(failsWith("nothing_to_read"));
  await expect(readPaper(setup(async () => { throw new SarvamError("timeout"); }).deps, JPEG)).rejects.toEqual(failsWith("summary_unavailable"));
});
test("a scanned PDF is sent on to be read", async () => {
  const { deps, sent } = setup(async () => "The premium is payable every year for ten years.");
  expect((await readPaper(deps, new TextEncoder().encode("%PDF-1.4 no text layer"))).text).toContain("ten years");
  expect(sent).toEqual(["paper.pdf application/pdf"]);
});

import { describe, expect, test } from "vitest";
import { recording } from "@/lib/recording";

const bytes = new Uint8Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
const ask = (range?: string) => recording(bytes, new Request("https://yaani.test/a", range ? { headers: { Range: range } } : {}));
const read = async (response: Response) => [...new Uint8Array(await response.arrayBuffer())];

describe("a recording", () => {
  test("is sent whole, and says that it can be played from the middle", async () => {
    const response = ask();
    expect(response.status).toBe(200);
    expect(response.headers.get("Accept-Ranges")).toBe("bytes");
    expect(await read(response)).toEqual([...bytes]);
  });

  test.each([
    ["bytes=4-", [4, 5, 6, 7, 8, 9], "bytes 4-9/10"],
    ["bytes=2-3", [2, 3], "bytes 2-3/10"],
    ["bytes=8-99", [8, 9], "bytes 8-9/10"],
    ["bytes=-3", [7, 8, 9], "bytes 7-9/10"],
  ])("sends only the part asked for: %s", async (range, part, sent) => {
    const response = ask(range);
    expect(response.status).toBe(206);
    expect(response.headers.get("Content-Range")).toBe(sent);
    expect(await read(response)).toEqual(part);
  });

  test("refuses a part that is not there", () => {
    for (const range of ["bytes=10-", "bytes=5-2", "bytes=-0"]) {
      expect(ask(range).status).toBe(416);
      expect(ask(range).headers.get("Content-Range")).toBe("bytes */10");
    }
  });

  test("sends everything if it cannot read the request", () => {
    for (const range of ["bytes=-", "bytes=1-2,4-5", "words=1-2"]) expect(ask(range).status).toBe(200);
  });
});

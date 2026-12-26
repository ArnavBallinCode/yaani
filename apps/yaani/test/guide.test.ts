import { existsSync, statSync } from "node:fs";
import { expect, test } from "vitest";
import { GET } from "@/app/guide/[lang]/route";
import { captions, GUIDE_LENGTH, guideText } from "@/lib/guide";
import { opening } from "@/lib/opening";

const LANGS = ["en", "hi", "mr"] as const;
const amounts = (line: string) => line.match(/₹[\d,]+/g) ?? [];

test("the guide says the same amounts in the same order in every language", () => {
  const english = guideText.en.lines.map(amounts);
  for (const lang of LANGS) expect(guideText[lang].lines.map(amounts), lang).toEqual(english);
});

test("its amounts are the ones the homepage works out", () => {
  const [first, second] = opening.rounds;
  expect(guideText.en.lines.flatMap(amounts)).toEqual([
    first!.borrowed, first!.borrowed, opening.fee, first!.received, second!.borrowed, second!.received,
  ]);
});

test("the captions follow one another and end with the film", () => {
  for (const lang of LANGS) {
    const times = [...captions(lang).matchAll(/00:00:(\d\d\.\d{3}) --> 00:00:(\d\d\.\d{3})/g)].map(([, from, to]) => [Number(from), Number(to)] as const);
    expect(times).toHaveLength(guideText[lang].lines.length);
    times.forEach(([from, to], i) => {
      expect(to).toBeGreaterThan(from);
      expect(from).toBeGreaterThanOrEqual(times[i - 1]?.[1] ?? 0);
    });
    expect(times.at(-1)![1]).toBe(GUIDE_LENGTH);
  }
});

test("captions are served for the three languages only", async () => {
  const get = (lang: string) => GET(new Request("http://localhost"), { params: Promise.resolve({ lang }) });
  const found = await get("hi");
  expect(found.headers.get("content-type")).toBe("text/vtt; charset=utf-8");
  expect(await found.text()).toMatch(/^WEBVTT\n/);
  for (const lang of ["ta", "constructor", ""]) expect((await get(lang)).status).toBe(404);
});

test("every language has its own film and picture, small enough for a phone", () => {
  for (const lang of LANGS) {
    const film = `apps/yaani/public/guide-${lang}.mp4`;
    expect(existsSync(film) && existsSync(film.replace("mp4", "jpg")), film).toBe(true);
    expect(statSync(film).size).toBeLessThan(4_000_000);
  }
});

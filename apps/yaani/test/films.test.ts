import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { loanFixture } from "@yaani/core/server";
import { captionsFor, films } from "@/app/film/catalog";
import { money } from "@/lib/loan-text";

test.each(Object.values(films))("$name has a page, media, captions and ordered chapters", film => {
  const { asset, href, phoneCut, chapters, duration } = film;
  const [minutes, seconds] = duration.split(":").map(Number);
  const end = minutes! * 60 + seconds!;
  const base = "apps/yaani/public/" + asset;
  expect(existsSync("apps/yaani/app" + href + "/page.tsx")).toBe(true);
  for (const file of phoneCut ? [base, base + "-phone"] : [base]) {
    expect(existsSync(file + ".mp4")).toBe(true);
    expect(existsSync(file + (phoneCut ? ".jpg" : ".png"))).toBe(true);
  }
  expect(readFileSync(base + ".en.vtt", "utf8")).toMatch(/^WEBVTT\n/);
  expect(chapters[0][0]).toBe(0);
  let previous = -1;
  for (const [at] of chapters) {
    expect(at).toBeGreaterThan(previous);
    expect(at).toBeLessThan(end);
    previous = at;
  }
});

test.each(["story", "short", "agreement"] as const)("%s keeps the same timing and amounts in every language", id => {
  const tracks = captionsFor(id);
  expect(tracks.map(t => t.lang)).toEqual(["en", "hi", "mr"]);
  function cues(lang: string) {
    const text = readFileSync(`apps/yaani/public/${films[id].asset}.${lang}.vtt`, "utf8");
    expect(text.startsWith("WEBVTT\n\n")).toBe(true);
    return text.trim().split("\n\n").slice(1).map(cue => {
      const [time, ...lines] = cue.split("\n");
      expect(time).toMatch(/^\d\d:\d\d:\d\d\.\d{3} --> \d\d:\d\d:\d\d\.\d{3}/);
      expect(lines.join("").trim()).not.toBe("");
      return { time, figures: lines.join(" ").match(/₹?\d+(?:,\d+)*/g) };
    });
  }
  const english = cues("en");
  expect(english).toHaveLength(id === "short" ? 20 : 31);
  for (const { lang } of tracks.slice(1)) expect(cues(lang)).toEqual(english);
});

test("the embedded loan captions follow the checked amounts and recorded prompts", () => {
  const cues = readFileSync("apps/yaani/public/yaani-embed.en.vtt", "utf8").trim().split("\n\n").slice(1);
  const transcript = cues.map(cue => cue.split("\n").slice(1).join(" ")).join(" ");
  for (const key of ["loan.guess", "loan.reveal_wrong", "loan.late", "loan.check1", "loan.check2"] as const) {
    expect(transcript).toContain(loanFixture.scripts[key].text.en);
  }
  const { amount, fee, received, lateCharge, totalRepaid } = loanFixture.facts;
  const amounts = [amount, fee, received, lateCharge, totalRepaid].map(fact => money(fact.value));
  amounts.push(money(2 * lateCharge.value));
  expect(new Set(transcript.match(/₹[\d,]+/g))).toEqual(new Set(amounts));
});

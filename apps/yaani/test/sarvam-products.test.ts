import { existsSync } from "node:fs";
import { expect, test } from "vitest";
import { dubReview, dubbing, uses } from "@/app/sarvam/uses";
import { captions, GUIDE_EXAMPLE_AT, guideText } from "@/lib/guide";
import { opening } from "@/lib/opening";
import { SCRIPTS, SUMMARY_LANGS } from "@/lib/summary-view";

const repo = "https://github.com/ArnavBallinCode/yaani/blob/main/";
test("the Sarvam tour links to real pages, implementations and the dubbing review", () => {
  const files = [dubReview, ...uses.flatMap(use => [use.to, ...use.files.map(file => file.url)])];
  for (const link of files) {
    const target = link.split(/[?#]/)[0]!;
    if (target.startsWith("/")) {
      expect(existsSync("apps/yaani/app" + target + "/page.tsx"), link).toBe(true);
    } else {
      expect(target.startsWith(repo), link).toBe(true);
      expect(existsSync(target.slice(repo.length)), link).toBe(true);
    }
  }
});

test.each(SUMMARY_LANGS)("the jump in %s points to the example corrected during review", lang => {
  const cue = captions(lang).split("\n\n").find(line => line.startsWith("00:00:" + GUIDE_EXAMPLE_AT.toFixed(3) + " -->"));
  const second = opening.rounds[1]!;
  expect(cue).toContain(guideText[lang].lines[4]);
  expect(cue).toContain(second.borrowed);
  expect(cue).toContain(second.received);
  for (const use of uses) {
    for (const words of [use.title, use.action, use.about]) expect(words[lang]).toMatch(SCRIPTS[lang]);
  }
  for (const code of SUMMARY_LANGS) expect(dubbing.labels[code][lang]).toMatch(SCRIPTS[lang]);
});

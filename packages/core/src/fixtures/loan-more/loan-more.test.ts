import { describe, expect, it } from "vitest";
import { MORE_CHECK_LANGS, type Localized } from "../../types";
import { commonScripts, loanFixture, resultHeadline } from "../server";
import { loanIn } from ".";

const SCRIPT_OF = {
  bn: /\p{Script=Bengali}/u, gu: /\p{Script=Gujarati}/u, kn: /\p{Script=Kannada}/u, ml: /\p{Script=Malayalam}/u,
  od: /\p{Script=Oriya}/u, pa: /\p{Script=Gurmukhi}/u, ta: /\p{Script=Tamil}/u, te: /\p{Script=Telugu}/u,
} as const;
const scripts: Readonly<Record<string, { readonly text: Localized }>> = { ...loanFixture.scripts, ...commonScripts };
const pointers = Object.entries(loanFixture.pointers).flatMap(([key, points]) => points.map((point) => ({ key, point })));
/** Each different figure once, however often a line says it. */
const figuresIn = (text: string) => [...new Set((text.match(/\d[\d,]*/g) ?? []).map((digits) => digits.replace(/,$/, "")))].sort();

describe.each(MORE_CHECK_LANGS)("the sample loan in %s", (lang) => {
  const lines = loanIn(lang);

  it("says every line with the same figures as the English", () => {
    for (const [key, { text }] of Object.entries(scripts)) expect(figuresIn(lines.script(key)), key).toEqual(figuresIn(text.en));
  });

  it("is written in its own letters, with every figure filled in", () => {
    const shown = [
      ...Object.keys(scripts).map(lines.script), ...loanFixture.steps.map(({ id }) => lines.step(id)),
      ...["received", "fee", "instalment", "totalRepaid", "totalCost", "lateCharge"].map(lines.fact),
      ...[null, 76_400, 80_000, 70_000].map(lines.headline), lines.readBack(3_600), lines.unit("months"), lines.unit("days"),
      ...pointers.map(({ point }) => lines.pen(point.note)).filter((note) => /\p{L}/u.test(note)),
    ];
    for (const text of shown) {
      expect(text).toMatch(SCRIPT_OF[lang]);
      expect(text).not.toMatch(/[{}A-Za-z]|undefined/);
      expect([...text].filter((letter) => /\p{L}/u.test(letter) && !SCRIPT_OF[lang].test(letter)), text).toEqual([]);
    }
  });

  it("starts the pen at words that the line says once", () => {
    for (const { key, point } of pointers) expect(lines.script(key).split(lines.pen(point.at)).length, `${key}: ${lines.pen(point.at)}`).toBeGreaterThanOrEqual(2);
  });

  it("tells the person how far off their guess was", () => {
    expect(resultHeadline(loanFixture, 80_000)).toMatchObject({ case: "expected_more", difference: 3_600 });
    expect(figuresIn(lines.headline(80_000))).toEqual(["3,600"]);
    expect(figuresIn(lines.headline(70_000))).toEqual(["6,400"]);
    expect(lines.headline(80_000)).not.toBe(lines.headline(70_000));
    expect(figuresIn(lines.headline(76_400))).toEqual(["18,244"]);
    expect(figuresIn(lines.headline(null))).toEqual(["18,244"]);
  });

  it("reads an amount back the Indian way", () => {
    expect(figuresIn(lines.readBack(150_000))).toEqual(["1,50,000"]);
  });

  it("has no line for anything but the sample loan", () => {
    expect(() => lines.script("gym.guess")).toThrow("gym.guess");
  });
});

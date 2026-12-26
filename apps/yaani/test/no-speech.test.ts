import { expect, test } from "vitest";
import { hasNoSpeech } from "@/lib/no-speech";

test.each([8_000, 16_000, 44_100, 48_000])("only suppresses clear silence or steady sound at %i Hz", (rate) => {
  const sound = (sample: (seconds: number) => number) => Float32Array.from({ length: rate }, (_, i) => sample(i / rate));
  const tone = (t: number) => 0.0001 * Math.sin(2 * Math.PI * 180 * t);
  expect(hasNoSpeech(sound(() => 0), rate)).toBe(true);
  expect(hasNoSpeech(sound(tone), rate)).toBe(true);
  expect(hasNoSpeech(sound(tone).slice(0, rate / 4), rate)).toBe(false);
  expect(hasNoSpeech(sound((t) => tone(t) * (1 + 0.05 * Math.sin(6 * Math.PI * t))), rate)).toBe(false);
  expect(hasNoSpeech(sound((t) => tone(t < 0.5 ? t : 2 * t)), rate)).toBe(false);
  expect(hasNoSpeech(sound((t) => t > 0.98 ? tone(t) : 0), rate)).toBe(false);
});

test("missing or invalid samples are inconclusive", () => {
  expect(hasNoSpeech(new Float32Array(), 16_000)).toBe(false);
  expect(hasNoSpeech(new Float32Array(16_000), 0)).toBe(false);
  expect(hasNoSpeech(new Float32Array(16_000).fill(NaN), 16_000)).toBe(false);
});

test("a padded codec frame can fade out or click, but a last quiet word still counts as sound", () => {
  const hum = Float32Array.from({ length: 48_000 }, (_, i) => 0.01 * Math.sin(2 * Math.PI * i / 400));
  expect(hasNoSpeech(hum.slice().fill(0, -1024), 48_000, true)).toBe(true);
  hum[hum.length - 1] = 0.02;
  expect(hasNoSpeech(hum, 48_000, true)).toBe(true);
  expect(hasNoSpeech(hum.fill(0, 0, 47_040), 48_000, true)).toBe(false);
});

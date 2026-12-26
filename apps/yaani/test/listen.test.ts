import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { recording, rounds } from "../app/listen/library";
import clips from "../app/listen/clips.json";
import inputs from "../../../tests/audio-audit/inputs.json";
import firstRun from "../../../tests/audio-audit/results.json";
import replay from "../../../tests/audio-audit/voice-replay.json";

// Bulbul generated these mono, 16-bit, 24 kHz PCM files with a 44-byte header.
function peaks(wav: Buffer) {
  const frames = (wav.length - 44) / 2;
  const peaks = Array.from({ length: 36 }, (_, i) => {
    let peak = 0;
    for (let j = Math.floor(i * frames / 36); j < Math.floor((i + 1) * frames / 36); j++) {
      peak = Math.max(peak, Math.abs(wav.readInt16LE(44 + 2 * j)));
    }
    return peak;
  });
  const loudest = Math.max(...peaks);
  return peaks.map(peak => Math.max(2, Math.round(32 * Math.sqrt(peak / loudest))));
}

test("each public clip has its original words, bytes, waveform and saved decision from both runs", () => {
  const included = new Set<string>();
  for (const lang of ["en", "hi", "mr"] as const) {
    for (const round of rounds) {
      for (const id of round[lang]) {
        const clip = recording(id);
        const wav = readFileSync(new URL("../public/replies/" + id + ".wav", import.meta.url));
        const fileHash = createHash("sha256").update(wav).digest("hex");
        expect(inputs.find(row => row.id === id)).toMatchObject({
          lang, question: round.question, text: clip.text, kind: clip.kind,
        });
        const original = firstRun.find(row => row.id === id && row.condition === "clean")!;
        expect(original.recovery ?? original).toMatchObject({ fileHash, accepted: false, verdict: clip.first });
        expect(replay.find(row => row.id === id)).toMatchObject({
          fileHash, batch: "retest", verdict: clip.verdict, result: clip.passed ? "verified" : "locked",
        });
        expect(wav.readUInt32LE(24)).toBe(24_000);
        expect((wav.length - 44) / 48_000).toBeCloseTo(clip.seconds, 2);
        expect(peaks(wav)).toEqual(clip.bars);
        expect(included.has(id)).toBe(false);
        included.add(id);
      }
    }
  }
  expect([...included].sort()).toEqual(Object.keys(clips).sort());
});

test("every language includes a guess, two different non-answers and a real miss", () => {
  for (const lang of ["en", "hi", "mr"] as const) {
    const [guess, held, missed] = rounds.map(r => r[lang].map(recording));
    expect(guess!.map(clip => clip.kind).sort()).toEqual(["correct", "uncertain"]);
    expect(held!.map(clip => clip.kind).sort()).toEqual(["ack", "wrong"]);
    expect([...guess!, ...held!].every(clip => clip.right === clip.passed)).toBe(true);
    expect(missed!.every(clip => clip.right)).toBe(true);
    expect(missed!.filter(clip => clip.passed)).toHaveLength(1);
  }
});

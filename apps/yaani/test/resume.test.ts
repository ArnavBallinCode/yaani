import { describe, expect, test } from "vitest";
import { lineFor } from "@/lib/engine";
import { sampleDoc } from "@/lib/docs";
import { resumeAt } from "@/lib/resume";
import { MOUTH_FPS } from "@/lib/view";

const at = (index: number) => index / MOUTH_FPS;

describe("carrying on after an interruption", () => {
  const talk = "j".repeat(24);
  const mouth = `${talk}aa${talk}`;

  test("goes back to the last pause, so it starts on a whole phrase", () => {
    expect(resumeAt(mouth, at(48))).toBeCloseTo(at(26));
  });

  test("one quiet moment inside a word is not a pause", () => {
    expect(resumeAt(`${talk}a${talk}`, at(48))).toBe(0);
  });

  test("stopped just after a pause, it goes back one phrase more, because the last words were talked over", () => {
    expect(resumeAt(mouth, at(30))).toBe(0);
  });

  test("starts again if it had said only one phrase, or nothing", () => {
    expect(resumeAt(mouth, at(20))).toBe(0);
    expect(resumeAt(mouth, 0)).toBe(0);
  });

  test("a line that was never measured goes back a little, and never before its start", () => {
    expect(resumeAt("", 10)).toBe(8);
    expect(resumeAt("", 1)).toBe(0);
  });

  test("in a real recording it goes back, but not far", () => {
    const { mouth: real } = lineFor(sampleDoc("udaan-loan-v1"), "loan.reveal_wrong", "hi");
    for (let i = 0; i < real.length; i++) {
      expect(resumeAt(real, at(i))).toBeLessThanOrEqual(at(i));
      expect(at(i) - resumeAt(real, at(i))).toBeLessThan(6);
    }
  });
});

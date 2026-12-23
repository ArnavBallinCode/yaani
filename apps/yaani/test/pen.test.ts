import { describe, expect, test } from "vitest";
import { nextMotion, STILL } from "../embed/pen.js";

const FRAME = 16;
/** Moves at one speed, in pixels per millisecond, for some frames. */
const move = (from: typeof STILL, vx: number, vy: number, frames: number, ms = FRAME) =>
  Array.from({ length: frames }).reduce<typeof STILL>((motion) => nextMotion(motion, { vx, vy }, ms), from);

describe("the character's body while it moves", () => {
  test("its feet trail behind the highlighter, whichever way it goes", () => {
    // Turning clockwise about the tip, which is above the feet, takes the feet to the left.
    expect(move(STILL, 0.6, 0, 12).swing).toBeGreaterThan(5);
    expect(move(STILL, -0.6, 0, 12).swing).toBeLessThan(-5);
  });

  test("it stretches at speed, then squashes a little as it stops", () => {
    const fast = move(STILL, 0.8, 0, 15);
    expect(fast.stretch).toBeGreaterThan(0.03);
    const stopping = Array.from({ length: 40 }, (_, i) => move(fast, 0, 0, i + 1).stretch);
    expect(Math.min(...stopping)).toBeLessThan(0);
  });

  test("it runs only while it moves, and comes to rest within a second and a half", () => {
    const fast = move(STILL, 0.8, 0, 15);
    expect(fast.step).toBeGreaterThan(STILL.step);
    const rested = move(fast, 0, 0, 94);
    expect(Math.abs(rested.swing)).toBeLessThan(0.1);
    expect(Math.abs(rested.stretch)).toBeLessThan(0.002);
    expect(rested.speed).toBeLessThan(0.01);
  });

  test.each([[50, 0, FRAME], [-50, 50, FRAME], [3, 3, 5000], [0.5, 0, 0]])("a jump or a slow frame never throws it about: %s, %s in %s ms", (vx, vy, ms) => {
    let motion = STILL;
    for (let i = 0; i < 200; i++) {
      motion = nextMotion(motion, { vx, vy }, ms);
      expect(Math.abs(motion.swing)).toBeLessThan(40);
      expect(Math.abs(motion.stretch)).toBeLessThan(0.25);
      expect(Object.values(motion).every(Number.isFinite)).toBe(true);
    }
  });

  test("it does not change the motion it was given", () => {
    const before = { ...STILL };
    nextMotion(STILL, { vx: 1, vy: 1 }, FRAME);
    expect(STILL).toEqual(before);
  });
});

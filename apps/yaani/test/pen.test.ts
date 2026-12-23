import { describe, expect, test } from "vitest";
import { follow, gesture, hold, nextMotion, STILL } from "../embed/pen.js";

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

describe("its hands while it explains", () => {
  const times = Array.from({ length: 1200 }, (_, i) => i * 25);
  const moods = ["idle", "talking", "listening", "thinking", "happy", "pointing"];

  test.each(moods)("its hands stay clear of the note and the wordmark beside it: %s", (mood) => {
    for (const now of times) for (const level of [0, 1]) for (const ground of [0, 1]) {
      const { handX, handY, aim, leftX, leftY, leftAim } = gesture(mood, level, now, ground);
      expect(Math.min(leftX - 4, leftX + 9 * Math.cos((leftAim * Math.PI) / 180))).toBeGreaterThanOrEqual(-8);
      expect(leftY).toBeGreaterThanOrEqual(28);
      const fingertip = handX + 9 * Math.cos((aim * Math.PI) / 180);
      expect(Math.max(handX + 4, fingertip)).toBeLessThanOrEqual(63);
      expect(handY).toBeGreaterThanOrEqual(28);
    }
  });

  test("it uses several different gestures while it talks, and holds each long enough to see", () => {
    const shapes = times.map((now) => { const { aim, index, fingers } = gesture("talking", 0, now, 1); return [aim, index, fingers].join(); });
    const left = times.map((now) => { const { leftAim, leftIndex, leftFingers } = gesture("talking", 0, now, 1); return [leftAim, leftIndex, leftFingers].join(); });
    expect(new Set(left).size).toBeGreaterThanOrEqual(5);
    expect(new Set(shapes).size).toBeGreaterThanOrEqual(5);
    const changes = shapes.filter((shape, i) => i > 0 && shape !== shapes[i - 1]).length;
    expect(times.at(-1)! / changes).toBeGreaterThan(700);
  });

  test("the marker is in its hand only while it marks", () => {
    const free = gesture("talking", 0, 0, 1);
    // Put away: the hand is free to explain.
    expect(hold(free, 0, 0)).toMatchObject({ leftX: free.leftX, leftY: free.leftY, leftAim: free.leftAim });
    // Marking: the hand is exactly where it holds the marker, whatever it was doing before.
    const holding = hold(free, 1, 0);
    expect(hold(gesture("happy", 1, 500, 1), 1, 0)).toMatchObject({ leftX: holding.leftX, leftY: holding.leftY, leftAim: holding.leftAim });
    expect(holding.leftX).not.toBe(free.leftX);
  });

  test("a hand starts gently, does not overshoot and arrives, even when a frame comes late", () => {
    let hand = { at: 0, pace: 0 };
    const path = Array.from({ length: 60 }, () => (hand = follow(hand, 10, 16)).at);
    expect(path[0]).toBeLessThan(path[3]! - path[2]!);
    expect(Math.max(...path)).toBeLessThanOrEqual(10);
    expect(path.at(-1)).toBeCloseTo(10, 1);
    expect(follow({ at: 0, pace: 0 }, 10, 5000).at).toBeCloseTo(10, 5);
  });
});

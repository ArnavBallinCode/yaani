import { describe, expect, test } from "vitest";
import { bearing, curve, foldPaper, follow, gesture, nextMotion, planeAt, rollPaper, SHEET, steer, STILL } from "../embed/paper.js";
import { timesOf, wayOf } from "../embed/pen.js";
import { asOneModule } from "../lib/pen-file";
import { readFileSync } from "node:fs";

const FRAME = 16;
/** Moves at one speed, in pixels per millisecond, for some frames. */
const move = (from: typeof STILL, vx: number, vy: number, frames: number, ms = FRAME) =>
  Array.from({ length: frames }).reduce<typeof STILL>((motion) => nextMotion(motion, { vx, vy }, ms), from);

describe("the character's body while it moves", () => {
  test("its feet trail behind, whichever way it goes", () => {
    // Turning clockwise takes the feet, which hang below, to the left.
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

  test("a hand starts gently, does not overshoot and arrives, even when a frame comes late", () => {
    let hand = { at: 0, pace: 0 };
    const path = Array.from({ length: 60 }, () => (hand = follow(hand, 10, 16)).at);
    expect(path[0]).toBeLessThan(path[3]! - path[2]!);
    expect(Math.max(...path)).toBeLessThanOrEqual(10);
    expect(path.at(-1)).toBeCloseTo(10, 1);
    expect(follow({ at: 0, pace: 0 }, 10, 5000).at).toBeCloseTo(10, 5);
  });
});

type Point = [number, number, number];
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const { W, H } = SHEET;

describe("the paper as it folds into a plane", () => {
  test("it starts as a flat sheet", () => {
    for (const [u, v] of [[0, 0], [W, H / 2], [-W, -H / 2]] as const) {
      const [x, y, z] = foldPaper(u, v, 0);
      expect([x, y, z].map((n) => Math.round(n * 1e6) / 1e6 + 0)).toEqual([u, v, 0]);
    }
  });

  test("it ends as a dart: a point at the nose, widest at the tail, with a keel under the wings", () => {
    const width = (v: number) => Math.max(...Array.from({ length: 9 }, (_, i) => Math.abs(foldPaper((W * i) / 8, v, 1)[0])));
    expect(width(H / 2 - 0.01)).toBeLessThan(2);
    expect(width(-H / 2)).toBeGreaterThan(width(0));
    expect(foldPaper(0, -H / 2, 1)[2]).toBeLessThan(foldPaper(W, -H / 2, 1)[2] - 3);
  });

  test("both sides fold the same way, and no point jumps between frames", () => {
    for (let u = 0; u <= W; u += W / 6) for (let v = -H / 2; v <= H / 2; v += H / 8) {
      let before = foldPaper(u, v, 0) as Point;
      for (let i = 1; i <= 100; i++) {
        const [x, y, z] = foldPaper(u, v, i / 100) as Point;
        const [mx, my, mz] = foldPaper(-u, v, i / 100) as Point;
        expect(mx).toBeCloseTo(-x, 6);
        expect([my, mz]).toEqual([y, z]);
        expect(gap(before, [x, y, z])).toBeLessThan(4);
        before = [x, y, z];
      }
    }
  });

  test("the corners turn on their creases without stretching", () => {
    const flat = gap(foldPaper(W, H / 2, 0) as Point, foldPaper(W, H / 2 - W, 0) as Point);
    for (const fold of [0.1, 0.2, 0.3]) expect(gap(foldPaper(W, H / 2, fold) as Point, foldPaper(W, H / 2 - W, fold) as Point)).toBeCloseTo(flat, 0);
  });
});

describe("the paper as it rolls into a marker", () => {
  test("it is a tube as long as the page, and its two sides meet without overlapping", () => {
    const [middle, edge, other] = [rollPaper(0, 0), rollPaper(W, 0), rollPaper(-W, 0)] as [Point, Point, Point];
    for (const [x, , z] of [middle, edge, other]) expect(Math.hypot(x, z)).toBeCloseTo(middle[2]);
    expect(rollPaper(0, H / 2)[1]! - rollPaper(0, -H / 2)[1]!).toBe(H);
    expect(gap(edge, other)).toBeLessThan(4);
    expect(edge[2]).toBeLessThan(0);
  });
});

describe("the one mark each place gets", () => {
  test.each([
    ["underline", "A processing fee of Rs. 3,600, which is not refundable", 2, "highlight"],
    ["underline", "Rs. 80,000", 1, "underline"],
    ["circle", "Rs. 3,600", 1, "circle"],
    ["circle", "joining fee of Rs. 1,000", 1, "circle"],
    // A circle cannot go round words on two lines.
    ["circle", "Rs. 76,400", 2, "underline"],
    ["tick", "The borrower will receive Rs. 76,400 in their bank account.", 1, "tick"],
  ])("%s on \"%s\" across %i line(s) is drawn as: %s", (mark, words, lines, way) => {
    expect(wayOf(mark, words, lines)).toBe(way);
  });
});

describe("how it flies", () => {
  const from = { x: 40, y: 300 };
  const to = { x: 200, y: 100 };

  test("a glide starts and ends exactly where it should", () => {
    const glide = (t: number) => curve(from, { x: 40, y: 230 }, { x: 154, y: 66 }, to, t);
    expect(glide(0)).toEqual(from);
    expect(glide(1)).toEqual(to);
  });

  test("it is a sheet before it takes off, a plane in the air and a sheet when it lands", () => {
    expect(planeAt("off", 0, 0)).toBe(0);
    expect(planeAt("off", 1, 0)).toBe(1);
    expect(planeAt("land", 0, 1)).toBe(1);
    expect(planeAt("land", 1, 1)).toBe(0);
    // From one standing place to another, it still folds on the way.
    expect(planeAt("land", 0.45, 0)).toBeGreaterThan(0.9);
    expect(planeAt("land", 0, 0)).toBe(0);
  });

  test("a long line takes longer than a short one, and it never keeps the voice waiting", () => {
    const [short, long] = timesOf([20, 400], 2.2, 1500) as [{ start: number; end: number }, { from: number; start: number; end: number }];
    expect(long.end - long.start).toBeGreaterThan((short.end - short.start) * 3);
    expect(long.from).toBe(short.end);
    expect(long.start).toBeGreaterThan(long.from);
    const drawing = timesOf(Array(9).fill(600), 2.2, 1500).reduce((sum: number, { start, end }: { start: number; end: number }) => sum + end - start, 0);
    expect(drawing).toBeCloseTo(1500);
  });

  test("its nose turns the short way round to where it is going", () => {
    // 0 is up and 90 is right.
    let heading = 0;
    for (let i = 0; i < 60; i++) heading = steer(heading, 90, 16);
    expect(heading).toBeCloseTo(90, 0);
    expect(steer(170, -170, 16)).toBeGreaterThan(170);
    expect(steer(10, 200, 0)).toBe(10);
  });
});

describe("its whole body while it explains", () => {
  const times = Array.from({ length: 1200 }, (_, i) => i * 25);

  test("it turns, bows and steps while it talks, not only its hands", () => {
    const poses = times.map((now) => bearing("talking", 0, now));
    const range = (part: "yaw" | "bow" | "shift") => Math.max(...poses.map((pose) => pose[part])) - Math.min(...poses.map((pose) => pose[part]));
    expect(range("yaw")).toBeGreaterThan(40);
    expect(range("bow")).toBeGreaterThan(20);
    expect(range("shift")).toBeGreaterThan(3);
  });

  test("it leaves the ground only when it is happy, and never steps onto the note", () => {
    for (const mood of ["idle", "talking", "listening", "thinking", "pointing"]) for (const now of times) {
      const { lift, shift } = bearing(mood, 0, now);
      expect(lift).toBe(0);
      expect(Math.abs(shift)).toBeLessThanOrEqual(3);
    }
    expect(Math.max(...times.map((now) => bearing("happy", 0, now).lift))).toBeGreaterThan(8);
  });
});

describe("the one file that websites and the extension load", () => {
  test("the module for websites runs, and offers the pen", async () => {
    const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");
    const served = asOneModule(read("../embed/paper.js"), read("../embed/pen.js"));
    const pen = await import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(served).toString("base64")}`);
    expect(pen.createPen).toBeTypeOf("function");
  });

  test("the extension's plain script runs, and offers the pen", () => {
    const page: { yaaniPen?: { createPen: unknown } } = {};
    new Function("globalThis", readFileSync(new URL("../../extension/pen.js", import.meta.url), "utf8"))(page);
    expect(page.yaaniPen?.createPen).toBeTypeOf("function");
  });
});

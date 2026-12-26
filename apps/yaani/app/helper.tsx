"use client";

import { useEffect, useRef } from "react";
import { drawPen, STILL } from "@/embed/paper.js";

export type HelperMood = "hello" | "idle" | "talking" | "listening" | "thinking";

/** Where its hips are in a square of 220, and how big it is there. */
const STANDS = { x: 110, y: 122, size: 1.75 };
const SQUARE = 220;
const POSE = { fold: 0, ground: 1, heading: 0, nib: undefined };

/** The character waves for the last part of every nine seconds it waits. Saying hello, it stays in that part, so it never stops waving. */
const HELLO = { every: 9000, from: 7560, lasts: 1400 };
const helloAt = (now: number) => Math.floor(now / HELLO.lasts) * HELLO.every + HELLO.from + (now % HELLO.lasts);

/** Our helper, drawn live. `side` is the square it stands in. The canvas is always 220 wide, and what is outside the square is cut off. */
export function Helper({ mood, side = SQUARE }: { mood: HelperMood; side?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const feels = useRef(mood);
  feels.current = mood;
  useEffect(() => {
    const draw = drawPen(canvas.current!);
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const scale = side / SQUARE;
    const place = { ...POSE, x: STANDS.x * scale, y: STANDS.y * scale, size: STANDS.size * scale };
    let frame = 0;
    const tick = (now: number) => {
      const isHello = feels.current === "hello";
      const look = { motion: STILL, calm: calm.matches, isWaiting: isHello || feels.current === "idle" };
      const level = feels.current === "talking" ? 0.35 + Math.sin(now / 130) * 0.3 : 0;
      draw(place, isHello ? "idle" : feels.current, level, isHello ? helloAt(now) : now, look);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [side]);
  return <div className="helper" aria-hidden="true"><canvas ref={canvas} /></div>;
}

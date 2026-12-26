import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createPen, findWords, GLIDE } from "@/embed/pen.js";
import { MOUTH_FPS, type PenPoint } from "@/lib/view";
import type { Track } from "./use-voice";

export type Mood = "idle" | "talking" | "listening" | "thinking" | "happy";
/** The pen sets off early, so its nose lands on an amount as the voice says it. */
const LEAD = GLIDE / 1000;

const loudness = ({ line }: Track, seconds: number) => Math.max(0, line.mouth.charCodeAt(Math.floor(seconds * MOUTH_FPS)) - 97 || 0) / 9;

/**
 * One pen, two places to draw. While the terms are on screen it walks out onto the website's page (v1.js draws it there).
 * Otherwise, as on a phone, it marks the quoted lines inside the widget. When it is not pointing it sits in the widget's header.
 */
export function usePen(root: RefObject<HTMLElement | null>, tell: (message: Record<string, unknown>) => void, parent: string, lang: string, onTap: (isOnPage: boolean) => void) {
  const inner = useRef<ReturnType<typeof createPen> | null>(null);
  const outside = useRef(false);
  const [termsVisible, setTermsVisible] = useState(false);
  const [hidden, setHidden] = useState(false);
  const spoken = useRef<{ track: Track; next: number; at: number } | null>(null);
  const tap = useRef(onTap);
  useEffect(() => { tap.current = onTap; });
  const mood = useRef<Mood>("idle");

  useEffect(() => {
    const find = (selector: string) => root.current?.querySelector(selector) ?? null;
    const pen = createPen({
      find: (words: string) => findWords(find(".quote"), words),
      avoid: () => [...(root.current?.querySelectorAll(".quote mark") ?? [])].flatMap((mark) => [...mark.getClientRects()]),
      seat: () => {
        const box = find("[data-seat]")?.getBoundingClientRect();
        return box ? { x: box.left + box.width * 0.13, y: box.top, size: box.height / 72 } : null;
      },
      bounds: () => ({ left: 0, top: 0, right: innerWidth, bottom: innerHeight }),
      stays: true, onlyBelow: true, onTap: () => tap.current(false),
    });
    inner.current = pen;
    return () => pen.remove();
  }, [root]);

  useEffect(() => {
    const listen = ({ source, origin, data }: MessageEvent) => {
      if (source !== window.parent || origin !== parent || data?.source !== "yaani-page") return;
      if (data.type === "tap") tap.current(true);
      if (data.type !== "terms") return;
      outside.current = data.visible === true;
      setTermsVisible(outside.current);
    };
    addEventListener("message", listen);
    return () => removeEventListener("message", listen);
  }, [parent]);

  const face = useCallback((next: Mood, level = 0) => {
    mood.current = next;
    inner.current?.face(next, level);
    if (outside.current) tell({ type: "pen", act: "face", mood: next, level });
  }, [tell]);

  const rest = useCallback(() => {
    inner.current?.rest();
    inner.current?.away(false);
    tell({ type: "pen", act: "rest" });
  }, [tell]);

  const point = useCallback(({ words, mark, note }: PenPoint) => {
    if (outside.current) {
      inner.current?.away(true);
      tell({ type: "pen", act: "point", words, mark, note, lang });
    } else inner.current?.point({ words, mark, note, lang });
  }, [tell, lang]);

  /** Called many times a second while a line is said, and once with null at the end. */
  const beat = useCallback((track: Track | null, seconds: number) => {
    if (!track) {
      if (spoken.current?.track.line.clip === "correct") rest();
      spoken.current = null;
      face(mood.current === "talking" ? "idle" : mood.current);
      return;
    }
    if (spoken.current?.track !== track) {
      spoken.current = { track, next: 0, at: 0 };
      // Nothing to show in this line, so it turns back to the person.
      if (track.line.clip === "correct") inner.current?.away(outside.current);
      else if (track.line.points.length === 0) rest();
    }
    const { points } = track.line;
    // Wound back after an interruption, so it marks those words again.
    if (seconds < spoken.current.at) spoken.current.next = points.filter(({ at }) => at < seconds).length;
    spoken.current.at = seconds;
    const due = points[spoken.current.next];
    if (due && seconds >= due.at - LEAD) {
      spoken.current.next++;
      point(due);
    }
    face(track.line.clip === "correct" ? "happy" : "talking", loudness(track, seconds));
  }, [face, point, rest]);

  const clear = useCallback(() => {
    inner.current?.clear();
    inner.current?.away(false);
  }, []);

  /** Stops explaining and turns back to the person. */
  const attend = useCallback(() => {
    clear();
    rest();
  }, [clear, rest]);

  const hide = useCallback((value: boolean) => {
    setHidden(value);
    inner.current?.hide(value);
    tell({ type: "pen", act: "hide", hidden: value });
  }, [tell]);

  return useMemo(() => ({ beat, face, clear, attend, hide, hidden, termsVisible }), [beat, face, clear, attend, hide, hidden, termsVisible]);
}

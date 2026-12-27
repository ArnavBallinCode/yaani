"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import styles from "./playback.module.css";

// Native controls work without JS. Once hydrated, keep the poster clear until the first play.
export function usePlayback() {
  const ref = useRef<HTMLVideoElement>(null);
  const [cover, setCover] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (video?.error) setFailed(true);
    else if (video?.paused) setCover(true);
  }, []);

  function play(time: number) {
    const player = ref.current!;
    setCover(false);
    player.currentTime = time;
    player.focus();
    void player.play().catch(() => player.focus());
  }

  const video = {
    ref, controls: !cover, tabIndex: cover ? -1 : 0, playsInline: true, preload: "none" as const,
    onPlay: () => setCover(false),
    onError: () => { setCover(false); setFailed(true); },
  };
  return { video, play, cover, failed };
}

export function PlayCover({ label, play }: { label: string; play: (time: number) => void }) {
  return (
    <button type="button" className={styles.play} onClick={() => play(0)} aria-label={label}>
      <svg width="52" height="52" viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="23" fill="currentColor" stroke="white" strokeWidth="2" />
        <path d="M19 14v20l15-10z" fill="white" />
      </svg>
    </button>
  );
}

export function useSoloMedia(ref: RefObject<HTMLElement | null>) {
  // The same page may also have the full film or a spoken prompt.
  useEffect(() => {
    const area = ref.current?.closest("main");
    if (!area) return;
    function solo(event: Event) {
      area?.querySelectorAll<HTMLMediaElement>("audio, video").forEach(other => {
        if (other !== event.target && !other.paused) other.pause();
      });
    }
    area.addEventListener("play", solo, true);
    return () => area.removeEventListener("play", solo, true);
  }, [ref]);
}

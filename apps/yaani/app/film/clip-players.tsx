"use client";
import { useEffect, useRef } from "react";
import { PlayCover, usePlayback } from "./playback";
import styles from "./screens.module.css";

type Clip = { title: string; asset: string; screen: string; transcript: string };

function ClipVideo({ asset, title }: Pick<Clip, "asset" | "title">) {
  const { video, play, cover, failed } = usePlayback();
  return (
    <div className={styles.frame}>
      <video {...video} width="1080" height="1920" aria-label={title}
        poster={`/${asset}.jpg`} src={`/${asset}.mp4`}>
        <track kind="captions" src={`/${asset}.en.vtt`} srcLang="en" label="English" />
      </video>
      {cover && <PlayCover play={play} label={`Play ${title} (0:15)`} />}
      {failed && <p role="alert">This clip couldn’t load. Read the transcript or open the screenshot.</p>}
    </div>
  );
}

export function ClipPlayers({ clips }: { clips: Clip[] }) {
  const pair = useRef<HTMLDivElement>(null);

  // The same page may also have the full film or a spoken prompt.
  useEffect(() => {
    const area = pair.current?.closest("main");
    if (!area) return;
    function solo(event: Event) {
      area?.querySelectorAll<HTMLMediaElement>("audio, video").forEach(other => {
        if (other !== event.target && !other.paused) other.pause();
      });
    }
    area.addEventListener("play", solo, true);
    return () => area.removeEventListener("play", solo, true);
  }, []);

  return (
    <div className={styles.pair} lang="en" ref={pair}>
      {clips.map(({ title, asset, screen, transcript }) => (
        <figure key={asset}>
          <ClipVideo asset={asset} title={title} />
          <figcaption>
            <h3>{title}</h3>
            <span>0:15 · Fictional loan · Scripted replies</span>
            <details>
              <summary>Read the transcript</summary>
              <p>{transcript}</p>
            </details>
            <a href={`/screens/${screen}.png`} aria-label={`Open the screenshot for ${title}`}>Open the screenshot ↗</a>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

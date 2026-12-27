"use client";
import type { SummaryLang } from "@/lib/summary-view";
import { captionsFor, films } from "./catalog";
import { PlayCover, usePlayback, useSoloMedia } from "./playback";
import styles from "./playback.module.css";

export function InlineFilm({ id, lang, label, transcript }: {
  id: "story" | "field"; lang: SummaryLang; label: string; transcript: string;
}) {
  const { asset, duration, href } = films[id];
  const { video, cover, failed, play } = usePlayback();
  useSoloMedia(video.ref);
  return (
    <>
      <div className={styles.inline}>
        <video {...video} width="1920" height="1080" aria-label={label} poster={`/${asset}.png`} src={`/${asset}.mp4`}>
          {captionsFor(id).map(track => (
            <track key={track.lang} kind="captions" src={`/${asset}.${track.lang}.vtt`}
              srcLang={track.lang} label={track.label} default={track.lang === lang && lang !== "en"} />
          ))}
        </video>
        {cover && <PlayCover play={play} label={`${label} (${duration})`} />}
      </div>
      {failed && <p role="alert" lang={lang}>
        {{ en: "The film couldn’t load.", hi: "फ़िल्म लोड नहीं हुई।", mr: "चित्रफीत लोड झाली नाही." }[lang]}{" "}
        <a href={href + "#transcripts"}>{transcript}</a>
      </p>}
    </>
  );
}

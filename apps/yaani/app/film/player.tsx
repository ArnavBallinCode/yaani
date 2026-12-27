"use client";
import { useEffect, useState } from "react";
import { PlayCover, usePlayback } from "./playback";
import { captionsFor, films, type Film } from "./catalog";

export function Player({ id }: { id: Film }) {
  const { asset, chapters, label, phoneCut } = films[id];
  const { video, play, cover, failed } = usePlayback();
  // Pick the cut once. Rotation must not restart playback.
  const [portrait, setPortrait] = useState<boolean | null>(null);
  const ready = !phoneCut || portrait !== null;
  const file = phoneCut && portrait ? asset + "-phone" : asset;
  useEffect(() => {
    setPortrait(phoneCut && window.matchMedia("(max-width: 640px) and (orientation: portrait)").matches);
  }, [phoneCut]);

  return <>
    <div className="reel" data-portrait={portrait || undefined}>
      <video {...video}
        poster={ready ? `/${file}.${phoneCut ? "jpg" : "png"}` : undefined}
        width={portrait ? 1080 : 1920} height={portrait ? 1920 : 1080}
        aria-label={label} src={ready ? `/${file}.mp4` : undefined}>
        {captionsFor(id).map(({ lang, label }) => (
          <track key={lang} kind="captions" src={`/${asset}.${lang}.vtt`} srcLang={lang} label={label} />
        ))}
      </video>
      {cover && <PlayCover play={play} label={`Play ${films[id].name} (${films[id].duration})`} />}
    </div>
    {phoneCut && <noscript><a href={"/" + asset + ".mp4"}>Open the video</a></noscript>}
    {failed && <p role="alert">The film couldn’t load. Read the transcript below or <a href={`/${file}.mp4`}>open the MP4</a>.</p>}
    {portrait !== null && <div className="chapters" role="group" aria-label="Play from a chapter">
      {chapters.map(([time, name]) => <button key={time} onClick={() => play(time)}>
        <span>{Math.floor(time / 60)}:{String(Math.floor(time % 60)).padStart(2, "0")}</span> {name}
      </button>)}
    </div>}
  </>;
}

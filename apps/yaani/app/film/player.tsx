"use client";
import { useEffect, useRef, useState } from "react";
import { films, type Film } from "./catalog";

export function Player({ id }: { id: Film }) {
  const { asset, chapters, label, phoneCut } = films[id];
  const film = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  // Pick the cut once, before loading any video. Rotation must not restart playback.
  const [portrait, setPortrait] = useState<boolean | null>(null);
  const ready = !phoneCut || portrait !== null;
  const file = phoneCut && portrait ? asset + "-phone" : asset;
  useEffect(() => {
    if (phoneCut) setPortrait(window.matchMedia("(max-width: 640px) and (orientation: portrait)").matches);
    if (film.current?.error) setFailed(true);
  }, [phoneCut]);
  return <>
    <video ref={film} controls playsInline preload="metadata" poster={ready ? `/${file}.${phoneCut ? "jpg" : "png"}` : undefined}
      width={portrait ? 1080 : 1920} height={portrait ? 1920 : 1080} data-portrait={portrait || undefined}
      aria-label={label} src={ready ? `/${file}.mp4` : undefined} onError={() => setFailed(true)}>
      <track kind="captions" src={`/${asset}.en.vtt`} srcLang="en" label="English" />
    </video>
    {phoneCut && <noscript><a href={"/" + asset + ".mp4"}>Open the video</a></noscript>}
    {failed && <p role="alert">The film couldn’t load. Read the transcript below or <a href={`/${file}.mp4`}>open the MP4</a>.</p>}
    <div className="chapters" role="group" aria-label="Play from a chapter">
      {chapters.map(([time, name]) => <button key={time} onClick={() => {
        const player = film.current!;
        player.currentTime = time;
        player.focus();
        void player.play().catch(() => player.focus());
      }}>{name}</button>)}
    </div>
  </>;
}

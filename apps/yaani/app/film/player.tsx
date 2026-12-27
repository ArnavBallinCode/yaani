"use client";
import { useEffect, useRef, useState } from "react";
import { captionsFor, films, type Film } from "./catalog";

export function Player({ id }: { id: Film }) {
  const { asset, chapters, label, phoneCut } = films[id];
  const film = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const [started, setStarted] = useState(false);
  // Pick the cut once. Rotation must not restart playback.
  const [portrait, setPortrait] = useState<boolean | null>(null);
  const ready = !phoneCut || portrait !== null;
  const file = phoneCut && portrait ? asset + "-phone" : asset;
  // Keep native controls without JS. On a small phone they obscure the poster until playback.
  const cover = portrait !== null && !started && !failed;
  useEffect(() => {
    setPortrait(phoneCut && window.matchMedia("(max-width: 640px) and (orientation: portrait)").matches);
    if (film.current?.error) setFailed(true);
    if (film.current && !film.current.paused) setStarted(true);
  }, [phoneCut]);

  function play(time: number) {
    const player = film.current!;
    setStarted(true);
    player.currentTime = time;
    player.focus();
    void player.play().catch(() => player.focus());
  }

  return <>
    <div className="reel" data-portrait={portrait || undefined}>
      <video ref={film} controls={!cover} tabIndex={cover ? -1 : 0} playsInline preload="none"
        poster={ready ? `/${file}.${phoneCut ? "jpg" : "png"}` : undefined}
        width={portrait ? 1080 : 1920} height={portrait ? 1920 : 1080}
        aria-label={label} src={ready ? `/${file}.mp4` : undefined} onError={() => setFailed(true)}>
        {captionsFor(id).map(({ lang, label }) => (
          <track key={lang} kind="captions" src={`/${asset}.${lang}.vtt`} srcLang={lang} label={label} />
        ))}
      </video>
      {cover && <button className="play-film" onClick={() => play(0)} aria-label={`Play ${films[id].name} (${films[id].duration})`}>
        <svg width="52" height="52" viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="23" fill="currentColor" stroke="white" strokeWidth="2" />
          <path d="M19 14v20l15-10z" fill="white" />
        </svg>
      </button>}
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

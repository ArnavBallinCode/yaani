"use client";
import { useRef, useState } from "react";

const chapters = [[0, "Fee"], [39.9, "Offers"], [61.9, "Practice"], [83.9, "Grading"], [99.3, "Integration"]] as const;

export function Player() {
  const film = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  return <>
    <video ref={film} controls playsInline preload="metadata" poster="/yaani-walkthrough.png" width="1920" height="1080"
      aria-label="Yaani loan walkthrough" src="/yaani-walkthrough.mp4" onError={() => setFailed(true)}>
      <track kind="captions" src="/yaani-walkthrough.en.vtt" srcLang="en" label="English" />
    </video>
    {failed && <p role="alert">The film couldn’t load. Read the transcript below or <a href="/yaani-walkthrough.mp4">open the MP4</a>.</p>}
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

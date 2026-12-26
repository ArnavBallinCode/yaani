"use client";
import { useEffect, useRef, useState } from "react";

const walkthrough = [[0, "Fee"], [39.9, "Offers"], [61.9, "Practice"], [83.9, "Grading"], [99.3, "Integration"]] as const;

const replies = [[0, "Fee"], [4.44, "Question"], [9.44, "English"], [19.04, "Hindi"], [28.56, "Marathi"], [38, "Results"]] as const;

export function Player({ asset }: { asset: "yaani-walkthrough" | "yaani-replies" }) {
  const short = asset === "yaani-replies";
  const chapters = short ? replies : walkthrough;
  const film = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  // Pick the cut once, before loading any video. Rotation must not restart playback.
  const [portrait, setPortrait] = useState<boolean | null>(null);
  const ready = !short || portrait !== null;
  const file = short && portrait ? "yaani-replies-phone" : asset;
  useEffect(() => {
    if (short) setPortrait(window.matchMedia("(max-width: 640px) and (orientation: portrait)").matches);
    if (film.current?.error) setFailed(true);
  }, [short]);
  return <>
    <video ref={film} controls playsInline preload="metadata" poster={ready ? `/${file}.${short ? "jpg" : "png"}` : undefined}
      width={portrait ? 1080 : 1920} height={portrait ? 1920 : 1080} data-portrait={portrait || undefined}
      aria-label={short ? "Six synthetic loan replies" : "Yaani loan walkthrough"} src={ready ? `/${file}.mp4` : undefined} onError={() => setFailed(true)}>
      <track kind="captions" src={`/${asset}.en.vtt`} srcLang="en" label="English" />
    </video>
    {short && <noscript><a href="/yaani-replies.mp4">Open the video</a></noscript>}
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

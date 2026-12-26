import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { Menu } from "../menu";
import { Player } from "./player";
import "./film.css";

export function Screening({ voices = false, title, intro, children }: {
  voices?: boolean; title: string; intro: string; children: ReactNode;
}) {
  const asset = voices ? "yaani-replies" : "yaani-walkthrough";
  const cues = readFileSync(`public/${asset}.en.vtt`, "utf8").trim().split(/\n\n/).slice(1);
  return (
    <div className="site screening" data-voices={voices || undefined}>
      <header className="nav">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <Menu lang="en" />
      </header>
      <main className="film">
        <nav aria-label="Films" className="films">
          <a href="/film" aria-current={!voices ? "page" : undefined}>Walkthrough · 1:54</a>
          <a href="/film/voices" aria-current={voices ? "page" : undefined}>Voice test · 0:42</a>
        </nav>
        <h1>{title}</h1>
        <p>{intro}</p>
        <Player asset={asset} />
        <details>
          <summary>Read the English transcript</summary>
          {cues.map(cue => <p key={cue}>{cue.split("\n").slice(1).join(" ")}</p>)}
        </details>
        {children}
      </main>
    </div>
  );
}

import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { Menu } from "../menu";
import { films, type Film } from "./catalog";
import { Player } from "./player";
import "./film.css";

export function Screening({ film = "walkthrough", title, intro, children }: {
  film?: Film; title: string; intro: string; children: ReactNode;
}) {
  const { asset, phoneCut } = films[film];
  const cues = readFileSync(`public/${asset}.en.vtt`, "utf8").trim().split(/\n\n/).slice(1);
  return (
    <div className="site screening" data-phone-cut={phoneCut || undefined}>
      <header className="nav">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <Menu lang="en" />
      </header>
      <main className="film">
        <nav aria-label="Films" className="films">
          {Object.entries(films).map(([id, item]) => (
            <a key={id} href={item.href} aria-current={film === id ? "page" : undefined}>
              {item.name}<span>{item.duration}</span>
            </a>
          ))}
        </nav>
        <h1>{title}</h1>
        <p>{intro}</p>
        <Player key={film} id={film} />
        <details>
          <summary>Read the English transcript</summary>
          {cues.map(cue => <p key={cue}>{cue.split("\n").slice(1).join(" ")}</p>)}
        </details>
        {children}
      </main>
    </div>
  );
}

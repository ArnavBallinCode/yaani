import { readFileSync } from "node:fs";
import type { ReactNode } from "react";
import { Menu } from "../menu";
import { captionsFor, films, type Film } from "./catalog";
import { Player } from "./player";
import "./film.css";

export function Screening({ film, title, intro, children }: {
  film: Film; title: string; intro: string; children: ReactNode;
}) {
  const { asset, phoneCut } = films[film];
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
        <div className="transcripts">
          {captionsFor(film).map(({ lang, label, read }) => {
            const cues = readFileSync(`public/${asset}.${lang}.vtt`, "utf8").trim().split(/\n\n/).slice(1);
            return (
              <details key={lang} name="transcript" lang={lang}>
                <summary>{read}</summary>
                {cues.map(cue => <p key={cue}>{cue.split("\n").slice(1).join(" ")}</p>)}
                <a href={`/${asset}.${lang}.vtt`} download>{label} (.vtt)</a>
              </details>
            );
          })}
        </div>
        {children}
      </main>
    </div>
  );
}

import { readFileSync } from "node:fs";
import { Menu } from "../menu";
import { Player } from "./player";
import "./film.css";

export const metadata = {
  title: "What happens before you agree? | Yaani",
  description: "Watch Yaani explain a fictional loan, compare offers, rehearse a lender conversation and challenge the grading rules.",
  openGraph: { images: ["/yaani-walkthrough.png"] },
};

export default function Film() {
  const cues = readFileSync("public/yaani-walkthrough.en.vtt", "utf8").trim().split(/\n\n/).slice(1);
  return (
    <div className="site screening">
      <header className="nav">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <Menu lang="en" />
      </header>
      <main className="film">
        <h1>What happens before you agree?</h1>
        <p>Fictional loan · 1 min 54 sec · Hindi opening with English captions</p>
        <Player />
        <details>
          <summary>Read the English transcript</summary>
          {cues.map(cue => <p key={cue}>{cue.split("\n").slice(1).join(" ")}</p>)}
        </details>
        <div className="actions">
          <a className="button" href="/demo/loan">Try the loan by voice or text</a>
          <a className="button second" href="/offers?sample=1">Compare both offers</a>
        </div>
        <p className="fine">
          Compare the <a href="/guide-en.mp4">English original</a> with the <a href="/guide-hi.mp4">Hindi dub</a> in the first 40 seconds.
          Sarvam Content Studio dubbed the guide. We recorded one Hindi line again with Bulbul.{" "}
          <a href="https://github.com/ArnavBallinCode/yaani/tree/main/dubbing">See the subtitles and how we checked the amounts</a>.
        </p>
        <p className="fine">Recorded on 27 December 2026. The agent follows a typed script. The grading figures show saved tests at recording time. <a href="/benchmarks">See current results</a>.</p>
      </main>
    </div>
  );
}

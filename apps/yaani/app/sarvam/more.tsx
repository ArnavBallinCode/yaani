import { useRef, useState } from "react";
import { GUIDE_EXAMPLE_AT, guideText } from "@/lib/guide";
import { opening } from "@/lib/opening";
import { SUMMARY_LANGS, type SummaryLang } from "@/lib/summary-view";
import { dubbing as t, dubReview, uses } from "./uses";
import s from "./more.module.css";

export function More({ lang }: { lang: SummaryLang }) {
  const [track, select] = useState<SummaryLang>("hi");
  const [failed, fail] = useState(false);
  const player = useRef<HTMLVideoElement>(null);
  const at = useRef(0);
  const keepCaptions = useRef(false);
  const guide = guideText[track];

  function change(next: SummaryLang) {
    if (next === track && !failed) return;
    const video = player.current;
    if (video) {
      video.pause();
      if (video.readyState >= 1) {
        at.current = video.ended ? 0 : video.currentTime;
        keepCaptions.current = video.textTracks[0]?.mode === "showing";
      }
      if (next === track) video.load();
    }
    fail(false);
    select(next);
  }

  async function playExample() {
    const video = player.current;
    if (!video) return;
    video.scrollIntoView({ block: "nearest" });
    at.current = GUIDE_EXAMPLE_AT;
    try {
      if (video.readyState >= 1) video.currentTime = at.current;
      await video.play();
    } catch {
      if (video === player.current && video.error) fail(true);
    }
  }

  return (
    <section id="more" aria-labelledby="dubbing-title" className={s.more}>
      <div className={s.compare}>
        <div className={s.words}>
          <p lang="en" className={s.label}>Sarvam Content Studio</p>
          <h2 id="dubbing-title">{t.title[lang]}</h2>
          <p>{t.intro[lang]}</p>
          <p>{t.check[lang]}</p>
          <p className={s.amount}>{opening.rounds[1]!.sum}</p>
          <div className={s.tabs} role="group" aria-label={t.title[lang]}>
            {SUMMARY_LANGS.map(code => <button type="button" key={code} data-guide={code} aria-pressed={code === track}
              onClick={() => change(code)}>{t.labels[code][lang]}</button>)}
          </div>
          <div className={s.links}>
            <button type="button" className={s.jump} onClick={playExample} disabled={failed}><span aria-hidden>▶</span> {t.jump[lang]}</button>
            <a href={dubReview}>{t.method[lang]} ↗</a>
          </div>
          <a href="/demo/reminder">{t.reminder[lang]} →</a>
          {failed && <p role="alert">{t.fail[lang]}</p>}
        </div>
        <video ref={player} key={track} controls playsInline preload="metadata" width={864} height={1080}
          aria-label={t.labels[track][lang]} src={"/guide-" + track + ".mp4"} poster={"/guide-" + track + ".jpg"}
          onLoadedMetadata={({ currentTarget: video }) => {
            if (at.current > 0 && at.current < video.duration) video.currentTime = at.current;
            if (keepCaptions.current && video.textTracks[0]) video.textTracks[0].mode = "showing";
          }} onError={() => fail(true)}>
          <track kind="captions" src={"/guide/" + track} srcLang={track} label={guide.captions} />
        </video>
      </div>
      <details className={s.script}>
        <summary>{guideText[lang].read} · <span lang={track}>{guide.captions}</span></summary>
        {guide.lines.map(line => <p lang={track} key={line}>{line}</p>)}
      </details>
      <h2>{t.more[lang]}</h2>
      {uses.map(use => <article className={s.use} key={use.name}>
        <div>
          <p className={s.label} lang="en">{use.name}</p>
          <h3>{use.title[lang]}</h3>
        </div>
        <div>
          <p>{use.about[lang]}</p>
          <div className={s.links}>
            <a href={use.to}>{use.action[lang]} {use.to.startsWith("/") ? "→" : "↗"}</a>
            {use.scan && <a href="/read?sample=scan">{use.scan[lang]} →</a>}
            {use.listen && <a href="/benchmarks#languages">{use.listen[lang]} →</a>}
            <span>{t.code[lang]} {use.files.map(file => <a href={file.url} key={file.name} lang="en">{file.name}.ts ↗</a>)}</span>
          </div>
        </div>
      </article>)}
    </section>
  );
}

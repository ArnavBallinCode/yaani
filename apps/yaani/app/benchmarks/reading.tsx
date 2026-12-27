"use client";

import { useEffect, useRef, useState } from "react";
import { dirOf, hasVoice, htmlLang, LANG_NAMES, READ_LANGS, type ReadLang, type SpokenLang } from "@/lib/summary-view";
import example from "./reading.json";

function highlightRate(text: string) {
  return text.split(/(\d+\s*(?:[%٪]|فیصد))/).map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part);
}

function Track({ lang, name }: { lang: SpokenLang; name: string }) {
  const player = useRef<HTMLAudioElement>(null);
  const [failed, fail] = useState(false);
  useEffect(() => {
    const audio = player.current;
    return () => audio?.pause();
  }, []);
  return (
    <>
      <audio controls preload="metadata" ref={player} src={"/examples/reader/" + lang + ".mp3"}
        aria-label={"Hear the " + name + " explanation"} onError={() => fail(true)} onPlaying={() => fail(false)} />
      {failed && <p role="alert" className="fine">Audio unavailable. You can still read the explanation above.</p>}
    </>
  );
}

export function Reading({ source, names }: { source: string; names: Record<ReadLang, string> }) {
  const [lang, choose] = useState<ReadLang>("hi");
  const items: Partial<Record<ReadLang, { title: string; text: string }>> = example.items;
  const item = items[lang];
  return (
    <div className="reading">
      <figure>
        <figcaption className="fine">Udaan Sample Finance · Fictional loan · Clause {example.clause}</figcaption>
        <blockquote>{highlightRate(source)}</blockquote>
        <a href="/examples/fictional-loan.png" className="fine">See the original scan →</a>
      </figure>
      <div className="reading-version">
        <label htmlFor="read-in">Read the explanation in</label>
        <div className="reading-picker">
          <select id="read-in" value={lang} onChange={event => choose(event.target.value as ReadLang)}>
            {READ_LANGS.map(code => <option value={code} key={code}>
              {names[code]}{code !== "en" && " · " + LANG_NAMES[code]}{!items[code] && " · Withheld"}
            </option>)}
          </select>
        </div>
        <div aria-live="polite" aria-atomic="true">
          {item ? <div lang={htmlLang(lang)} dir={dirOf(lang)}>
            <strong>{item.title}</strong>
            <p>{highlightRate(item.text)}</p>
          </div> : <p>We withheld this version. The Tamil explanation kept the 4% but called the fee interest. Read the original line or choose another language.</p>}
        </div>
        {item && (hasVoice(lang)
          ? <Track key={lang} lang={lang} name={names[lang]} />
          : <p className="fine">{names[lang]} is text only in this reader.</p>)}
      </div>
    </div>
  );
}

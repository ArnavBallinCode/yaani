"use client";
import { useEffect, useState } from "react";
import { guideText } from "@/lib/guide";
import type { Lessons } from "@/lib/lessons";
import { loanText } from "@/lib/loan-text";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import { ListenButton, ToolHeader, useReader } from "../tool";

type Lesson = Lessons[number];
const words = (lang: SummaryLang) => (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];

export function Learn({ content }: { content: Record<SummaryLang, Lessons> }) {
  const [lang, setLang] = useState<SummaryLang>("en");
  const [hash, setHash] = useState("");
  useEffect(() => {
    setLang(savedLang());
    const select = () => setHash(window.location.hash.slice(1));
    select();
    window.addEventListener("hashchange", select);
    return () => window.removeEventListener("hashchange", select);
  }, []);
  const topics = content[lang];
  const lesson = topics.find(({ id }) => id === hash) ?? topics[0];
  const tr = words(lang);
  return (
    <div className="tool learn" lang={lang}>
      <ToolHeader lang={lang} label={loanText[lang].language} disabled={false} onChoose={(l) => { setLang(l); saveLang(l); }} />
      <main className="site">
        <h1>{tr("What will you really pay?", "असल में कितना देना होगा?", "खरं तर किती द्यावे लागतील?")}</h1>
        <nav aria-label={tr("Money lessons", "पैसों के पाठ", "पैशांचे धडे")}>
          {topics.map(({ id, name }, i) => (
            <a key={id} id={id} href={`#${id}`} aria-current={id === lesson.id ? "step" : undefined}>{i + 1} · {name}</a>
          ))}
        </nav>
        <Example key={lang + lesson.id} lesson={lesson} lang={lang} />
        <p className="fine">{tr("Unsure? Ask a person at the lender or shop to explain the written offer.",
          "संदेह है? ऋणदाता या दुकान में किसी से लिखित प्रस्ताव समझाने को कहें।",
          "शंका आहे? कर्जदाता किंवा दुकानातील व्यक्तीला लेखी प्रस्ताव समजावून सांगायला सांगा.")}</p>
      </main>
    </div>
  );
}

function Example({ lesson, lang }: { lesson: Lesson; lang: SummaryLang }) {
  const [choice, choose] = useState("");
  const reader = useReader([lesson.explanation], lang);
  const tr = words(lang), guide = guideText[lang], t = loanText[lang];
  return (
    <section className="lesson" aria-labelledby="question">
      <div>
        <p className="label">{tr("Fictional offer", "काल्पनिक प्रस्ताव", "काल्पनिक प्रस्ताव")}</p>
        {lesson.quotes.map((quote, i) => (
          <blockquote key={quote} lang="en">
            {lesson.id === "emi" && <strong>{i ? "B" : "A"} · </strong>}{quote}
          </blockquote>
        ))}
        <h2 id="question">{lesson.question}</h2>
        <div className="tools" role="group" aria-labelledby="question">
          {lesson.choices.map((value) => (
            <button className="plain" key={value} aria-pressed={choice === value} onClick={() => choose(value)}>{value}</button>
          ))}
        </div>
        <div role="status">
          {choice && <div className="working">
            <strong>{choice === lesson.answer ? tr("That's right.", "सही जवाब।", "बरोबर.") : tr("Check the figures again.", "आँकड़े फिर देखें।", "आकडे पुन्हा पाहा.")}</strong>
            {lesson.working.map((row) => <div key={row}>{row}</div>)}
            <p>{lesson.explanation.text}</p>
          </div>}
        </div>
        {lesson.id !== "fee" && choice && <>
          <div className="tools">
            <ListenButton isOn={reader.now !== null} onClick={reader.toggle} listen={t.listen} stop={t.stop} />
            <span className="fine">{tr("Voice by Sarvam Bulbul", "आवाज़ Sarvam Bulbul की", "आवाज Sarvam Bulbul चा")}</span>
          </div>
          {reader.voiceDown && <p role="alert">{t.voiceDown}</p>}
        </>}
        <a href={lesson.href}>{lesson.action} →</a>
      </div>
      {lesson.id === "fee" && <figure>
        <video aria-label={guide.title} controls playsInline preload="none" width="864" height="1080" poster={`/guide-${lang}.jpg`} src={`/guide-${lang}.mp4`}>
          <track kind="captions" src={`/guide/${lang}`} srcLang={lang} label={guide.captions} default />
        </video>
        <figcaption className="fine">{tr(
          "Sarvam Bulbul voices the English and Marathi guides. Sarvam Content Studio dubbed the Hindi guide.",
          guide.voices,
          "मराठी आणि इंग्रजी आवाज Sarvam Bulbul चे आहेत. हिंदी डबिंग Sarvam Content Studio ने केलं आहे.",
        )}</figcaption>
        <details>
          <summary>{guide.read}</summary>
          {guide.lines.map((line) => <p key={line}>{line}</p>)}
        </details>
      </figure>}
    </section>
  );
}

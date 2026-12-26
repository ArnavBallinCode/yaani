"use client";

import { useEffect, useRef, useState } from "react";
import { loanText } from "@/lib/loan-text";
import { practiceCallText } from "@/lib/practice-call-text";
import { practiceFor } from "@/lib/practices";
import { savedLang, saveLang } from "@/lib/saved-lang";
import type { SummaryLang } from "@/lib/summary-view";
import type { walkthrough } from "@/lib/walkthrough";
import { OpeningCheck } from "../opening";
import { ToolHeader } from "../tool";

type Example = ReturnType<typeof walkthrough>;

export function Journey({ examples }: { examples: Record<SummaryLang, Example> }) {
  const [lang, choose] = useState<SummaryLang>("en");
  const [run, reset] = useState(0);
  useEffect(() => choose(savedLang()), []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <div className="tool">
      <ToolHeader lang={lang} label={loanText[lang].language} disabled={false} onChoose={next => { saveLang(next); choose(next); }} />
      <Tour key={run + lang} lang={lang} demo={examples[lang]} restart={() => reset(run + 1)} />
    </div>
  );
}

function Tour({ lang, demo, restart }: { lang: SummaryLang; demo: Example; restart: () => void }) {
  const tr = (en: string, hi: string, mr: string) => ({ en, hi, mr })[lang];
  const titles = [
    tr("Will the loan cover your bill?", "क्या लोन से पूरा बिल भर पाएँगे?", "कर्जातून पूर्ण बिल भरता येईल का?"),
    tr("Back to the first offer", "पहले प्रस्ताव पर लौटें", "पहिल्या ऑफरकडे परत"),
    tr("Which costs less overall?", "कुल खर्च किसमें कम है?", "एकूण खर्च कुठे कमी आहे?"),
    tr("Question the agent", "एजेंट से पूछिए", "एजंटला विचारा"),
    tr("Your comparison", "आपकी तुलना", "तुमची तुलना"),
  ];
  const [step, go] = useState(0);
  const [solved, solve] = useState(false);
  const [pick, select] = useState("");
  const [failed, fail] = useState(false);
  const [question, edit] = useState("");
  const [asked, ask] = useState<string[]>([]);
  const t = practiceCallText[lang];
  const agent = practiceFor(lang, { kind: "sample" });
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);
  const last = asked.at(-1);
  const sources = agent.asks.filter(item => last && item.find([last]));
  const done = step === titles.length - 1;
  const quote = (text: string) => <blockquote lang="en" key={text}><mark>{text}</mark></blockquote>;
  const advance = step === 0 ? solved : step === 2 ? !!pick : step === 3 ? !!last : !done;
  return (
    <main className="site tour" lang={lang}>
      <div className="tour-index">
        <span>{loanText[lang].sampleNote}</span>
        <span>{step + 1} / {titles.length}</span>
      </div>
      <h1 ref={title} tabIndex={-1}>{titles[step]}</h1>
      {step === 0 && <OpeningCheck lang={lang} onSolved={() => solve(true)} />}
      {step === 1 && <>
        {quote(demo.quotes[1]!)}
        <p className="lead">{demo.description}</p>
        <audio controls preload="none" aria-label={loanText[lang].listen} src={`/demo/hear/${lang}`} onError={() => fail(true)} />
        {failed && <p role="alert">{loanText[lang].voiceDown}</p>}
        <p className="fine">{tr("Recorded with Sarvam Bulbul", "सर्वम बुलबुल की रिकॉर्डिंग", "सर्वम बुलबुलचे ध्वनिमुद्रण")}</p>
      </>}
      {(step === 2 || done) && <>
        <p>{tr("Same amount received. Fixed payments, no other charges.", "दोनों में समान रकम मिलेगी। तय किस्तें, कोई और शुल्क नहीं।", "दोन्हींत तेवढीच रक्कम मिळते. ठरलेले हप्ते, इतर शुल्क नाही.")}</p>
        <div className="tour-offers">
          {demo.schedules.map((schedule, i) => {
            const letter = i ? "B" : "A";
            return <div key={letter}>
              {pick ? <><strong>{letter} · {schedule.monthly} = {schedule.paid}</strong><p>{loanText[lang].rows.cost} · {schedule.cost}</p></>
                : <button className="plain" onClick={() => select(letter)}>{letter} · {schedule.monthly}</button>}
            </div>;
          })}
        </div>
        {pick && <div className="note" role="status">
          {!done && <p>{tr("You chose", "आपने चुना", "तुम्ही निवडले")} {pick}.</p>}
          <strong>{demo.conclusion}</strong>
        </div>}
        <details><summary>{t.paper}</summary>{demo.quotes.map(quote)}</details>
      </>}
      {step === 3 && <>
        <p className="fine">{t.typeSub}</p>
        <p className="lead">{agent.greeting}</p>
        <form className="tour-ask" onSubmit={event => {
          event.preventDefault();
          if (question.trim()) { ask([...asked, question.trim()]); edit(""); }
        }}>
          <label htmlFor="ask-agent">{t.say}</label>
          <input id="ask-agent" autoComplete="off" maxLength={300} value={question} onChange={event => edit(event.target.value)} />
          <button className="primary" disabled={!question.trim()}>{t.send}</button>
        </form>
        <div className="tools">{agent.asks.map(item =>
          <button key={item.id} className="link" onClick={() => ask([...asked, item.example])}>{item.example}</button>
        )}</div>
        <div role="status">
          {last && <><p>{t.you} · {last}</p><strong>{t.lender} · {agent.reply(last, asked.length - 1)}</strong>
            {sources.map(item => item.paper?.lines.map(quote))}
          </>}
        </div>
      </>}
      {advance && <button className="primary" onClick={() => go(step + 1)}>{titles[step + 1]} →</button>}
      {done && <>
        <a className="primary" download="yaani-example.txt" href={"data:text/plain;charset=utf-8," + encodeURIComponent(demo.report)}>
          {tr("Download the figures and source lines", "आँकड़े और मूल पंक्तियाँ डाउनलोड करें", "आकडे आणि मूळ ओळी डाउनलोड करा")}
        </a>
        <a href="/offers?sample=1">{tr("Practise asking for a better offer", "बेहतर प्रस्ताव माँगने का अभ्यास करें", "चांगली ऑफर मागण्याचा सराव करा")}</a>
        <a href="/practice">{t.title}</a>
        <a href="/demo/loan">{tr("Try the full spoken check", "बोलकर पूरी जाँच करें", "बोलून पूर्ण तपासणी करा")}</a>
      </>}
      <footer>
        <p>{t.made} {tr("For help, ask a person at the lender.", "मदद के लिए ऋणदाता से बात करें।", "मदतीसाठी कर्जदात्याशी बोला.")}</p>
        <button className="link" onClick={restart}>{tr("Start again", "फिर से शुरू करें", "पुन्हा सुरू करा")}</button>
      </footer>
    </main>
  );
}

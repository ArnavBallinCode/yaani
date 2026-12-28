import { useEffect, useRef, useState, type ReactNode } from "react";
import { gradeChoice, summaryCheck, type CheckPoint } from "@/lib/summary-check";
import { summaryText } from "@/lib/summary-text";
import type { SummaryLang } from "@/lib/summary-view";

const words = {
  en: {
    start: "Check I understood", question: "Which term would you check?", label: "Choose a line or type 1 or 2", submit: "Check",
    unclear: "Please enter just 1 or 2.", correct: "You picked the relevant term.", wrong: "This is the term to check for that situation.",
    retry: "Try another situation", back: "Back to summary", help: "Unsure? Show this line to someone at the company and ask how it applies to you.",
  },
  hi: {
    start: "जाँचें कि मैं समझ गया या नहीं", question: "आप कौन सी शर्त देखेंगे?", label: "एक लाइन चुनें या 1 या 2 लिखें", submit: "जाँचें",
    unclear: "सिर्फ़ 1 या 2 लिखें।", correct: "आपने सही शर्त चुनी।", wrong: "इस स्थिति में ये शर्त देखिए।",
    retry: "दूसरी स्थिति आज़माएँ", back: "सारांश पर लौटें", help: "शक है? कंपनी के किसी कर्मचारी को ये लाइन दिखाकर पूछें कि ये आप पर कैसे लागू होती है।",
  },
  mr: {
    start: "मला समजलं का ते तपासा", question: "तुम्ही कोणती अट पाहाल?", label: "एक ओळ निवडा किंवा 1 किंवा 2 लिहा", submit: "तपासा",
    unclear: "फक्त 1 किंवा 2 लिहा.", correct: "तुम्ही योग्य अट निवडली.", wrong: "या परिस्थितीत ही अट पाहा.",
    retry: "दुसरी परिस्थिती पाहा", back: "सारांशाकडे परत जा", help: "शंका आहे? कंपनीच्या एखाद्या कर्मचाऱ्याला ही ओळ दाखवून ती तुम्हाला कशी लागू होते ते विचारा.",
  },
};

interface Props {
  points: readonly CheckPoint[];
  lang: SummaryLang;
  quiet: () => void;
  highlight: (quote: string | null) => void;
  children: (paused: boolean) => ReactNode;
}

export function PageCheck({ points, lang, quiet, highlight, children }: Props) {
  const check = summaryCheck(points, lang);
  const [round, setRound] = useState<{ retry: boolean; correct: 1 | 2 } | null>(null);
  const [verdict, setVerdict] = useState<ReturnType<typeof gradeChoice> | null>(null);
  const [draft, setDraft] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const t = words[lang];
  const answered = verdict === "wrong" || verdict === "correct";
  useEffect(() => {
    if (round) heading.current?.focus();
  }, [round, answered]);

  function begin(retry: boolean) {
    quiet();
    highlight(null);
    setDraft("");
    setVerdict(null);
    setRound({ retry, correct: Math.random() < 0.5 ? 1 : 2 });
  }

  // Keep Ask in the same position in both fragments to retain prior questions.
  if (!round || !check) return (
    <>
      {check && <button className="plain" ref={start} onClick={() => begin(false)}>{t.start}</button>}
      {children(false)}
    </>
  );

  const { target, other, situations } = check;
  const choices = round.correct === 1 ? [target, other] : [other, target];
  function submit(answer: string, correct: 1 | 2) {
    const result = gradeChoice(answer, correct);
    setVerdict(result);
    setDraft("");
    if (result !== "unclear") {
      quiet();
      highlight(target.quote);
    }
  }

  return (
    <>
      <section className="asking" style={{ overflowWrap: "anywhere" }}>
        <h2 className="ask" ref={heading} tabIndex={-1} style={{ scrollMarginTop: 90 }}>
          {answered ? t[verdict] : situations[round.retry ? 1 : 0]}
        </h2>
        {answered ? (
          <>
            <p className="body">{target.text}</p>
            <figure className="quote">
              <figcaption>{summaryText[lang].line}</figcaption>
              <blockquote lang="und"><mark>{target.quote}</mark></blockquote>
            </figure>
            {verdict === "wrong" && !round.retry && <button className="primary" onClick={() => begin(true)}>{t.retry}</button>}
          </>
        ) : (
          <>
            <p className="body">{t.question}</p>
            <ol className="points">
              {choices.map(({ quote, text }, index) => (
                <li key={quote}>
                  <button onClick={() => submit(String(index + 1), round.correct)}>{text}</button>
                  <figure className="quote"><figcaption>{summaryText[lang].line}</figcaption><blockquote lang="und">{quote}</blockquote></figure>
                </li>
              ))}
            </ol>
            <form className="type" onSubmit={(event) => { event.preventDefault(); submit(draft, round.correct); }}>
              <label htmlFor="page-choice">{t.label}</label>
              <input id="page-choice" autoComplete="off" inputMode="numeric" value={draft} onChange={(event) => setDraft(event.target.value)} />
              <button className="primary" disabled={!draft.trim()}>{t.submit}</button>
            </form>
            {verdict === "unclear" && <p role="alert" className="note">{t.unclear}</p>}
          </>
        )}
        <p className="note">{t.help}</p>
        <div className="links"><button onClick={() => {
          setRound(null);
          highlight(null);
          requestAnimationFrame(() => start.current?.focus());
        }}>{t.back}</button></div>
      </section>
      {children(true)}
    </>
  );
}

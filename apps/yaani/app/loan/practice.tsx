"use client";

import { useEffect, useRef, useState } from "react";
import { gradePractice, practiceQuestion, practiceText, type PracticeLoan } from "@/lib/loan-practice";
import type { SummaryLang } from "@/lib/summary-view";

export function LoanPractice({ lang, ...loan }: PracticeLoan & { lang: SummaryLang }) {
  const [topic, setTopic] = useState<"course" | "budget">("course");
  const [retry, setRetry] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof gradePractice> | null>(null);
  const field = useRef<HTMLInputElement>(null);
  const feedback = useRef<HTMLParagraphElement>(null);
  const t = practiceText[lang];
  const question = practiceQuestion(loan, lang, topic, retry);
  const answered = result === "correct" || result === "wrong";
  const tryAgain = result === "wrong" && !retry;

  useEffect(() => {
    if (answered) feedback.current?.focus();
    else if (retry || topic === "budget" || result === "unclear") field.current?.focus();
  }, [answered, result, retry, topic]);

  return (
    <details className="next">
      <summary className="link">{t.title}</summary>
      {answered ? (
        <>
          <p ref={feedback} tabIndex={-1}>{result === "correct" && t.right + " "}{question.explanation}</p>
          {(tryAgain || (result === "correct" && topic === "course")) && (
            <button type="button" className="link" onClick={() => {
              if (!tryAgain) setTopic("budget");
              setRetry(tryAgain);
              setResult(null);
            }}>{tryAgain ? t.retry : t.next}</button>
          )}
        </>
      ) : (
        <form className="numbers" onSubmit={(event) => {
          event.preventDefault();
          setResult(gradePractice(field.current!.value, question.answerPaise));
        }}>
          <div className="all">
            <label htmlFor="practice">{question.prompt}</label>
            <input id="practice" ref={field} autoComplete="off" inputMode="decimal" aria-describedby="practice-hint"
              aria-invalid={result === "unclear" || undefined} onChange={() => setResult(null)} />
            <p id="practice-hint" role="status" className={result === "unclear" ? "wrong" : "fine"}>
              {result === "unclear" ? t.unclear : t.hint}
            </p>
          </div>
          <button className="primary go">{t.check}</button>
        </form>
      )}
      <p>{t.help}</p>
    </details>
  );
}

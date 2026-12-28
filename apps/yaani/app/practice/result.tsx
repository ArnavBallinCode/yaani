import { Fragment } from "react";
import { ownOfferText } from "@/lib/own-offer-text";
import type { Heard } from "@/lib/practice-asked";
import { practiceCallText, type PracticeCallText } from "@/lib/practice-call-text";
import type { Practice } from "@/lib/practices";
import { situationText } from "@/lib/situation-text";
import type { SummaryLang } from "@/lib/summary-view";

/** What the person said about one cost, in their own words, and how to ask outright when they didn't. */
function Yours({ heard: { asked, near }, example, t }: { heard: Heard; example: string; t: PracticeCallText }) {
  const quotes = (lines: readonly string[]) => lines.map((line) => <Fragment key={line}> <q>{line}</q></Fragment>);
  if (asked.length > 0) return <p>{asked.length > 1 ? t.parts : t.asked}{quotes(asked)}</p>;
  if (near.length === 0) return <p>{t.missed} “{example}”</p>;
  return <><p className="near"><strong>{t.near}</strong>{quotes(near)}</p><p>{t.straight} “{example}”</p></>;
}

interface ResultProps {
  readonly lang: SummaryLang;
  readonly practice: Practice;
  /** One for each of the offer's hidden costs. */
  readonly heard: readonly Heard[];
  /** Who judged the questions. Null while Sarvam is still reading one, or when nobody asked anything. */
  readonly judge: "prism" | "words" | null;
  readonly onAgain: () => void;
}
export function Result({ lang, practice, heard, judge, onAgain }: ResultProps) {
  const t = practiceCallText[lang];
  return (
    <section className="found-out">
      <h2>{t.result}</h2>
      <p className="lead">{practice.count.replace("{n}", String(heard.filter(({ asked }) => asked.length > 0).length))}</p>
      <ul>
        {practice.asks.map(({ id, name, example, paper }, i) => (
          <li key={id} data-asked={heard[i]!.asked.length > 0 || undefined}>
            <h3>{name}</h3>
            <Yours heard={heard[i]!} example={example} t={t} />
            {paper ? (
              <blockquote>
                <span>{paper.from}</span>
                {paper.amount && <strong>{paper.amount}</strong>}
                {paper.lines.map((line) => <div key={line}><mark>{line.trim()}</mark></div>)}
              </blockquote>
            ) : <p className="not-shown">{ownOfferText[lang].missing}</p>}
          </li>
        ))}
      </ul>
      {practice.rule && <p className="rule">{practice.rule.text} <a href={practice.rule.href} target="_blank" rel="noreferrer">{situationText[lang].source}</a></p>}
      <p><strong>{t.real}</strong></p>
      {judge && <p className="fine">{judge === "prism" ? t.judged : t.judgedAlone}</p>}
      <button className="primary" onClick={onAgain}>{t.again}</button>
    </section>
  );
}

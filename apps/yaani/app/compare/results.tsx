"use client";

import { useEffect, type ReactNode, type RefObject } from "react";
import { guideText } from "@/lib/compare-guide-text";
import { asMessage, BONUS, CHECK, WHEN, type Item } from "@/lib/compare-items";
import { compareText } from "@/lib/compare-text";
import type { Comparison } from "@/lib/compare-view";
import type { Day } from "@/lib/day";
import type { SummaryLang } from "@/lib/summary-view";
import { ListenButton, Message } from "../tool";
import { AskChoices } from "../widget/ask";
import { BonusBox } from "./bonus-box";
import { Guide } from "./guide";
import { Instalments } from "./instalments";
import { TellBack } from "./tell-back";
import { Times } from "./times";
import { useGuide, type Voice } from "./use-guide";

interface Props {
  lang: SummaryLang;
  result: Comparison;
  /** What they asked and were told, and then the rest of the paper. The voice counts through both. */
  asked: readonly Item[];
  whole: readonly Item[];
  /** Whether the rest of the paper is still being read, or could not be. */
  wholeIs: "busy" | "failed" | "ready";
  /** What they first wrote or said. */
  told: string;
  paper: string;
  voice: Voice;
  /** It goes on explaining aloud by itself until somebody presses Stop. */
  onLoud: (isLoud: boolean) => void;
  heading: RefObject<HTMLHeadingElement | null>;
  onEdit: () => void;
  onRetry: () => void;
  isSample: boolean;
  start: Day | null;
  onStart: (day: Day) => void;
}

export function Results({ lang, result: { points, sums, partial }, asked, whole, wholeIs, told, paper, voice, onLoud, heading, onEdit, onRetry, isSample, start, onStart }: Props) {
  const t = compareText[lang];
  const g = guideText[lang];
  const items = [...asked, ...whole];
  const guide = useGuide({ lang, told, paper, items, sums, voice, start, onStart });
  const { now } = voice;
  const reading = now === null ? null : (items[now]?.key ?? null);
  const isInWhole = now !== null && now >= asked.length;
  // The page follows the voice, so nobody has to hunt for the line.
  useEffect(() => {
    if (!reading) return;
    const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`compare-${reading}`)?.scrollIntoView({ block: "nearest", behavior: isCalm ? "auto" : "smooth" });
  }, [reading]);

  function toggle(isOn: boolean, from: number) {
    onLoud(!isOn);
    if (isOn) guide.stop();
    else guide.listen(from);
  }

  const picture = sums?.when ? <Times lang={lang} timing={sums.when} guide={guide} /> : sums?.loan ? <Instalments lang={lang} loan={sums.loan} guide={guide} /> : null;
  const options = Object.fromEntries(asked.flatMap(({ key, choices }) => choices
    ? [[key, <AskChoices key={key} choices={choices} busy={guide.isBusy || guide.mic.recording} onChoose={guide.send} />]]
    : []));
  const isEmpty = asked.length === 0;
  const count = points.filter(({ verdict }) => verdict === "different").length;
  const open = points.filter(({ verdict }) => verdict !== "same");
  const title = isEmpty ? t.empty : points.length === 0 ? g.found : count === 0 ? (open.length ? t.unsettled : t.different.none) : count === 1 ? t.different.one : t.different.many.replace("{n}", String(count));
  const message = [
    t.message.start,
    ...open.map(({ said, quotes, verdict }, i) => `${i + 1}. ${t.message.told}: “${said}”\n${verdict === "different" ? `${t.message.paper}: “${quotes.join(" ")}”` : t.message.none}`),
  ].join("\n\n");
  return (
    <section className="results">
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {isEmpty && <p className="lead">{t.emptySub}</p>}
      {points.length > 0 && open.length === 0 && <p className="lead">{t.noneSub}</p>}
      {isSample && <p className="fine">{t.sampleNote}</p>}
      <div className="tools">
        {!isEmpty && <ListenButton isOn={now !== null && !isInWhole} onClick={() => toggle(now !== null && !isInWhole, 0)} listen={t.listen} stop={t.stop} />}
        <button className="link" onClick={onEdit}>{t.edit}</button>
      </div>
      {!isEmpty && <Entries items={asked.filter(({ key }) => key !== CHECK)} lang={lang} reading={reading} more={{ ...options, [WHEN]: picture, [BONUS]: sums?.bonus?.takesRate && <BonusBox lang={lang} guide={guide} /> }} />}
      {partial && <p className="note">{t.partial}</p>}
      {sums && <TellBack lang={lang} sums={sums} guide={guide} />}

      <section className="whole">
        <h2>{g.whole}</h2>
        {wholeIs === "busy" && <p className="lead" role="status">{g.reading}</p>}
        {wholeIs === "failed" && <><p className="note" role="alert">{g.noWhole}</p><button className="plain" onClick={onRetry}>{g.retry}</button></>}
        {whole.length > 0 && (
          <>
            <ListenButton isOn={isInWhole} onClick={() => toggle(isInWhole, asked.length)} listen={g.hearWhole} stop={t.stop} />
            <Entries items={whole} lang={lang} reading={reading} />
          </>
        )}
      </section>

      {open.length > 0 && <Message title={t.ask} sub={t.askSub} text={message} copy={t.copy} copied={t.copied} lang={lang} />}
      {items.length > 0 && (
        <Message title={g.keep} sub={g.keepSub} text={asMessage(items, lang)} copy={t.copy} copied={t.copied} lang={lang} see={g.see}>
          <button className="plain" onClick={printAll}>{g.print}</button>
        </Message>
      )}
      <Guide lang={lang} guide={guide} isSilent={voice.voiceDown} />
    </section>
  );
}

/** On paper nothing can be tapped open, so every line is shown. */
function printAll() {
  document.querySelectorAll<HTMLDetailsElement>(".promises details").forEach((each) => { each.open = true; });
  window.print();
}

/** A paragraph of small print beside a simple answer is what people came here to get away from, so it is one tap away. */
const LONG = 240;
function Source({ quotes, lang }: { quotes: readonly string[]; lang: SummaryLang }) {
  if (quotes.length === 0) return null;
  const lines = <blockquote lang="und">{quotes.map((quote) => <mark key={quote}>{quote}</mark>)}</blockquote>;
  if (quotes.join(" ").length <= LONG) return lines;
  return <details><summary>{guideText[lang].source}</summary>{lines}</details>;
}

function Entries({ items, lang, reading, more }: { items: readonly Item[]; lang: SummaryLang; reading: string | null; more?: Readonly<Record<string, ReactNode>> }) {
  return <ol className="promises">{items.map((item) => <Entry key={item.key} item={item} lang={lang} isNow={item.key === reading}>{more?.[item.key]}</Entry>)}</ol>;
}

function Entry({ item: { key, label, head, isTheirs, verdict, text, note, quotes }, lang, isNow, children }: { item: Item; lang: SummaryLang; isNow: boolean; children?: ReactNode }) {
  return (
    <li id={`compare-${key}`} data-verdict={verdict} data-now={isNow || undefined}>
      <div>
        {label && <p className="fine">{label}</p>}
        {isTheirs ? <q>{head}</q> : head && <h3>{head}</h3>}
      </div>
      <div>
        {verdict && (
          <p className="verdict">
            {verdict === "same" && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5.5 5.5L20 6.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            {compareText[lang].verdict[verdict]}
          </p>
        )}
        {text && <p className="says">{text}</p>}
        {children}
        <Source quotes={quotes} lang={lang} />
        {note && <p className="fine">{note}</p>}
      </div>
    </li>
  );
}

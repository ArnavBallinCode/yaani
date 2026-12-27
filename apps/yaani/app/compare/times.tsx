import { useEffect, useState, type FormEvent } from "react";
import { guideText } from "@/lib/compare-guide-text";
import type { Timing } from "@/lib/compare-view";
import { addYears, dayText, isDay, type Day } from "@/lib/day";
import type { SummaryLang } from "@/lib/summary-view";
import type { GuideState } from "./use-guide";

const span = (from: number, count: number) => ({ gridColumn: `${from} / span ${count}` });

/** When the money goes in and comes out, as a picture and as three dates. The dates need the day that the policy started. */
export function Times({ lang, timing, guide: { start: said, tellStart, isBusy, mic } }: { lang: SummaryLang; timing: Timing; guide: GuideState }) {
  const g = guideText[lang];
  const t = g.times;
  const { term, pays, gets, first, isExact, start: printed } = timing;
  const start = printed ?? said;
  const [draft, setDraft] = useState("");
  // A date that was spoken shows in the box too, so that a wrong one can be put right.
  useEffect(() => { if (said?.length === 10) setDraft(said); }, [said]);

  const after = (years: number) => (years === 0 ? t.atStart : t.after.replace("{n}", String(years)));
  const at = (years: number) => (start ? dayText(addYears(start, years), lang) : after(years));
  const firstMoney = isExact ? at(first) : start ? `${at(first - 1)} – ${at(first)}` : t.during.replace("{n}", String(first));

  function submit(event: FormEvent) {
    event.preventDefault();
    const day: Day = draft;
    if (isDay(day)) tellStart(day);
  }
  return (
    <div className="times">
      <div className="bars" style={{ gridTemplateColumns: `repeat(${term}, 1fr)` }} aria-hidden="true">
        <span className="pays" style={span(1, pays)}>{t.pay}</span>
        <span className="gets" style={span(term - gets + 1, gets)}>{t.get}</span>
        <small style={span(1, Math.ceil(term / 2))}>{t.years}: 1</small>
        <small className="end" style={span(Math.ceil(term / 2) + 1, Math.floor(term / 2))}>{term}</small>
      </div>
      <dl>
        <div><dt>{t.last}</dt><dd>{at(pays - 1)}</dd></div>
        <div><dt>{t.first}</dt><dd>{firstMoney}</dd></div>
        <div><dt>{t.ends}</dt><dd>{at(term)}</dd></div>
      </dl>
      {!printed && (
        <form className="type" onSubmit={submit}>
          <label htmlFor="policy-start">{g.startLabel}</label>
          <input id="policy-start" type="date" min="1950-01-01" max="2069-12-31" value={draft} onChange={(event) => setDraft(event.target.value)} />
          <button className="primary" disabled={!isDay(draft) || isBusy || mic.recording}>{g.startGo}</button>
        </form>
      )}
    </div>
  );
}

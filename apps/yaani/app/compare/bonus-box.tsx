import { useState, type FormEvent } from "react";
import { bonusText } from "@/lib/bonus-text";
import { bonusRateIn } from "@/lib/policy-bonus";
import type { SummaryLang } from "@/lib/summary-view";
import type { GuideState } from "./use-guide";

/** The yearly rate that the company gave, for somebody who would rather type it than say it. */
export function BonusBox({ lang, guide: { tellRate, isBusy, mic } }: { lang: SummaryLang; guide: GuideState }) {
  const [draft, setDraft] = useState("");
  const t = bonusText[lang];
  const rate = bonusRateIn(`${draft}%`, "en");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (rate !== null) tellRate(String(rate));
  }
  return (
    <div className="times">
      <form className="type" onSubmit={submit}>
        <label htmlFor="bonus-rate">{t.label}</label>
        <input id="bonus-rate" type="text" inputMode="decimal" autoComplete="off" maxLength={5} value={draft} onChange={(event) => setDraft(event.target.value.trim())} />
        <button className="primary" disabled={rate === null || isBusy || mic.recording}>{t.go}</button>
      </form>
    </div>
  );
}

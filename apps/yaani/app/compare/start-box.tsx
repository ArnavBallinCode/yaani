import { useEffect, useState, type FormEvent } from "react";
import { isDay, type Day } from "@/lib/day";
import type { GuideState } from "./use-guide";

/** The day that everything is counted from, for somebody who would rather pick it than say it. */
export function StartBox({ label, go, guide: { start: said, tellStart, isBusy, mic } }: { label: string; go: string; guide: GuideState }) {
  const [draft, setDraft] = useState("");
  // A date that was spoken shows in the box too, so that a wrong one can be put right.
  useEffect(() => { if (said?.length === 10) setDraft(said); }, [said]);

  function submit(event: FormEvent) {
    event.preventDefault();
    const day: Day = draft;
    if (isDay(day)) tellStart(day);
  }
  return (
    <form className="type" onSubmit={submit}>
      <label htmlFor="start-day">{label}</label>
      <input id="start-day" type="date" min="1950-01-01" max="2069-12-31" value={draft} onChange={(event) => setDraft(event.target.value)} />
      <button className="primary" disabled={!isDay(draft) || isBusy || mic.recording}>{go}</button>
    </form>
  );
}

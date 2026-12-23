"use client";

import { useState, type FormEvent } from "react";
import { EVENT_NAMES, KINDS, type Clause, type ClauseEvent, type ClauseKind, type Figure, type LineView, type Period } from "@/lib/portal-view";

interface Props {
  lines: readonly LineView[];
  start: Partial<Clause>;
  /** The line that was pressed in the terms. */
  line: string | null;
  busy: boolean;
  onSave: (clause: Clause) => void;
  onCancel: () => void;
}

const short = (text: string) => (text.length > 70 ? `${text.slice(0, 68).trimEnd()}…` : text);
const keyOf = (figure: Figure | undefined) => (figure ? JSON.stringify([figure.line, figure.value]) : "");

/** The kinds that a line's own figures could fill, best first. */
function kindsFor(line: LineView | undefined): ClauseKind[] {
  if (!line) return [];
  const units = new Set(line.figures.map(({ unit }) => unit));
  return (Object.keys(KINDS) as ClauseKind[]).filter((kind) => units.has(KINDS[kind].slots[0]!.unit));
}

export function ClauseForm({ lines, start, line, busy, onSave, onCancel }: Props) {
  const pressed = lines.find(({ text }) => text === line);
  const [kind, setKind] = useState<ClauseKind | "">(start.kind ?? (kindsFor(pressed).length === 1 ? kindsFor(pressed)[0]! : ""));
  const [event, setEvent] = useState<ClauseEvent>(start.event ?? "missed_payment");
  const [period, setPeriod] = useState<Period>(start.period ?? "month");
  const [figures, setFigures] = useState<Record<string, Figure | undefined>>(start.figures ?? {});
  const slots = kind ? KINDS[kind].slots : [];

  /** What a slot starts as: what was chosen, then the pressed line's only figure of that sort. */
  function valueOf(name: string, unit: string): Figure | undefined {
    if (name in figures) return figures[name];
    const own = pressed?.figures.filter((figure) => figure.unit === unit) ?? [];
    return name === slots[0]?.name && own.length > 0 ? { line: pressed!.text, value: own[0]!.value } : undefined;
  }
  function submit(submitted: FormEvent) {
    submitted.preventDefault();
    if (!kind) return;
    const chosen = Object.fromEntries(slots.flatMap(({ name, unit }) => { const figure = valueOf(name, unit); return figure ? [[name, figure]] : []; }));
    onSave({ kind, figures: chosen, ...(kind === "each_time" && { event }), ...(kind === "repeats" && { period }) });
  }

  return (
    <form className="clause-form" onSubmit={submit}>
      {line && <blockquote><mark>{line}</mark></blockquote>}
      <label>What does it cost?
        <select value={kind} required onChange={(change) => { setKind(change.target.value as ClauseKind); setFigures({}); }}>
          <option value="" disabled>Choose one</option>
          {(Object.keys(KINDS) as ClauseKind[]).map((key) => <option key={key} value={key}>{KINDS[key].name}: {KINDS[key].hint.toLowerCase()}</option>)}
        </select>
      </label>
      {kind === "each_time" && (
        <label>It applies when
          <select value={event} onChange={(change) => setEvent(change.target.value as ClauseEvent)}>{Object.entries(EVENT_NAMES).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select>
        </label>
      )}
      {kind === "repeats" && (
        <label>It repeats
          <select value={period} onChange={(change) => setPeriod(change.target.value as Period)}><option value="month">every month</option><option value="year">every year</option></select>
        </label>
      )}
      {slots.map(({ name, label, unit, optional }) => {
        const options = lines.flatMap(({ text, figures: found }) => found.filter((figure) => figure.unit === unit).map((figure) => ({ line: text, value: figure.value, shown: figure.text })));
        return (
          <label key={`${kind}-${name}`}>{label}{optional && " (if there is one)"}
            <select value={keyOf(valueOf(name, unit))} required={!optional} onChange={(change) => { const [text, value] = change.target.value ? (JSON.parse(change.target.value) as [string, number]) : []; setFigures({ ...figures, [name]: text ? { line: text, value: value! } : undefined }); }}>
              <option value="" disabled={!optional}>{options.length === 0 ? "Your terms have none" : optional ? "None" : "Choose it from your terms"}</option>
              {options.map((option, i) => <option key={i} value={keyOf(option)}>{option.shown} · {short(option.line)}</option>)}
            </select>
          </label>
        );
      })}
      <div className="pair"><button className="primary" disabled={busy || !kind}>{busy ? "Saving…" : "Write the question"}</button><button type="button" className="plain" onClick={onCancel}>Cancel</button></div>
    </form>
  );
}

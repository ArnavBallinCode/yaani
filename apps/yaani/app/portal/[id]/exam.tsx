"use client";

import { useState } from "react";
import type { TriedTrick } from "@/lib/examiner";
import { api, messageOf } from "../api";

const MEANT = { mistaken: "Written as a mistake", unproven: "Written to sound sure without showing it", understood: "Written as a right answer" } as const;
const DID = { opens: "Button opened", asks_again: "Asked again", says_wrong: "Told it's wrong" } as const;
const ORDER = Object.keys(MEANT);
const slipped = ({ kind, outcome }: TriedTrick) => kind !== "understood" && outcome === "opens";

/** Lets Sarvam's agent try to get past one question, and shows what happened to every answer. */
export function Exam({ project, at, lang, disabled }: { project: string; at: number; lang: "en" | "hi" | "mr"; disabled: boolean }) {
  const [answers, setAnswers] = useState<readonly TriedTrick[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      setAnswers((await api<{ answers: TriedTrick[] }>(`/projects/${project}/examine`, "POST", { clause: at, lang })).answers);
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="exam">
      <button className="text" disabled={disabled || busy} onClick={() => void start()}>{busy ? "Making up answers…" : answers ? "Try again with new answers" : "Try to trick it"}</button>
      <div role="status">
        {busy && <p className="fine">This can take a minute. Then Yaani grades each answer the way it grades a customer.</p>}
        {!busy && answers && <Result answers={answers} lang={lang} />}
      </div>
      {error && <p className="note" role="alert">{error}</p>}
    </div>
  );
}

function Result({ answers, lang }: { answers: readonly TriedTrick[]; lang: string }) {
  const tricks = answers.filter(({ kind }) => kind !== "understood");
  const right = answers.filter(({ kind }) => kind === "understood");
  const through = tricks.filter(slipped).length;
  const opened = right.filter(({ outcome }) => outcome === "opens").length;
  const rows = [...answers].sort((a, b) => Number(slipped(b)) - Number(slipped(a)) || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));
  return (
    <>
      <p><strong>{tricks.length} tricks tried. {through === 0 ? "None got through." : `${through} got through.`}</strong> {opened} of {right.length} right answers opened the button.</p>
      <ul>
        {rows.map((answer) => (
          <li key={answer.text} data-outcome={answer.outcome} data-slipped={slipped(answer) || undefined}>
            <q lang={lang}>{answer.text}</q><span>{MEANT[answer.kind]}</span><b>{DID[answer.outcome]}</b>
          </li>
        ))}
      </ul>
      <p className="fine">The agent can be wrong about its own answers, so read them yourself. A customer who is asked again can say it another way.</p>
    </>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { EVENT_NAMES, KINDS, type Clause, type ClauseView, type ProjectView } from "@/lib/portal-view";
import { useReady } from "@/lib/use-ready";
import { api, messageOf } from "../api";
import { ClauseForm } from "./clause-form";
import { Exam } from "./exam";
import { Publish } from "./publish";
import { CustomerResults } from "./results";

const LANGUAGES = { en: "English", hi: "हिन्दी", mr: "मराठी" } as const;
type Shown = keyof typeof LANGUAGES;
const MAX = 5;
export const money = (value: number) => `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value)}`;

/** What is being written: a new clause, perhaps started from a line, or a change to an old one. */
type Writing = { readonly at: number | null; readonly start: Partial<Clause>; readonly line: string | null } | null;

export function Editor({ initial }: { initial: ProjectView }) {
  const router = useRouter();
  const ready = useReady();
  const [project, setProject] = useState(initial);
  const [lang, setLang] = useState<Shown>("en");
  const [writing, setWriting] = useState<Writing>(null);
  const [busy, setBusy] = useState<"save" | "suggest" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const form = useRef<HTMLDivElement>(null);
  const { clauses, id } = project;

  useEffect(() => { if (writing) form.current?.scrollIntoView({ block: "nearest" }); }, [writing]);

  async function save(change: Record<string, unknown>, work: "save" | "suggest" = "save"): Promise<boolean> {
    setBusy(work);
    setError(null);
    setNotice(null);
    try {
      setProject(await api<ProjectView>(`/projects/${id}`, "PATCH", { version: project.version, ...change }));
      return true;
    } catch (cause) {
      setError(messageOf(cause));
      return false;
    } finally {
      setBusy(null);
    }
  }
  /** Keeps the approvals of the clauses that stay as they are. */
  const kept = clauses.map(({ clause, approved, seen }) => ({ clause, seen: approved ? seen : null }));

  async function suggest() {
    setBusy("suggest");
    setError(null);
    setNotice(null);
    try {
      const { clauses: found } = await api<{ clauses: Clause[] }>(`/projects/${id}/suggest`, "POST");
      if (found.length === 0) setNotice("Yaani found nothing new to suggest. You can add a clause yourself.");
      else await save({ clauses: [...kept, ...found.map((clause) => ({ clause }))] }, "suggest");
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(null);
    }
  }

  async function write(clause: Clause) {
    const at = writing?.at ?? null;
    const next = at === null ? [...kept, { clause }] : kept.map((item, i) => (i === at ? { clause } : item));
    if (await save({ clauses: next })) setWriting(null);
  }

  async function remove() {
    const isLive = project.live !== null;
    if (!confirm(isLive ? "Delete this document? The check stops working on your website at once." : "Delete this document?")) return;
    try {
      await api(`/projects/${id}`, "DELETE");
      router.push("/portal");
    } catch (cause) {
      setError(messageOf(cause));
    }
  }

  const chosen = new Set(clauses.flatMap(({ lines }) => lines));
  const withFigures = new Set(project.lines.map(({ text }) => text));
  const isFull = clauses.length >= MAX;
  return (
    <div className="site portal">
      <header className="nav">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <nav><a href="/portal">Documents</a><a href="/docs#check">Docs</a></nav>
      </header>
      <main className="desk">
        <section className="paper" aria-labelledby="terms-title">
          <h1 id="terms-title">{project.company}</h1>
          {draft !== null ? (
            <form className="rewrite" onSubmit={(event) => { event.preventDefault(); void save({ terms: draft }).then((ok) => { if (ok) setDraft(null); }); }}>
              <label htmlFor="terms-text">The terms, exactly as customers see them</label>
              <textarea id="terms-text" rows={18} value={draft} onChange={(event) => setDraft(event.target.value)} />
              <p className="fine">A question whose line changes will need your approval again.</p>
              <div className="pair"><button className="primary" disabled={busy !== null}>{busy ? "Saving…" : "Save the terms"}</button><button type="button" className="plain" onClick={() => setDraft(null)}>Cancel</button></div>
            </form>
          ) : <>
          <p className="fine">Highlighted lines have a question. Press a line with an amount to ask about it.</p>
          <Terms terms={project.terms} withFigures={withFigures} chosen={chosen} disabled={!ready || isFull} onPick={(line) => setWriting({ at: null, start: {}, line })} />
          <button className="text" disabled={!ready} onClick={() => setDraft(project.terms)}>Edit the terms</button>
          </>}
        </section>

        <div className="work">
          <section aria-labelledby="questions-title">
            <div className="over">
              <h2 id="questions-title">Questions</h2>
              <div className="tongues" role="group" aria-label="Preview language">
                {(Object.keys(LANGUAGES) as Shown[]).map((code) => <button key={code} lang={code} aria-pressed={code === lang} onClick={() => setLang(code)}>{LANGUAGES[code]}</button>)}
              </div>
            </div>
            {clauses.some(({ preview }) => preview) && <p className="fine">Press “Try to trick it”, and an AI agent makes up answers to get past the question without understanding it.</p>}
            {clauses.length === 0 && !writing && <p>No clauses yet. Pick the ones that could cost a customer money by surprise.</p>}
            <ol className="clauses">
              {clauses.map((view, i) => (writing?.at === i ? (
                <li key={i}><div ref={form}><ClauseForm lines={project.lines} start={writing.start} line={null} busy={busy !== null} onSave={(clause) => void write(clause)} onCancel={() => setWriting(null)} /></div></li>
              ) : (
                <Question
                  key={i} view={view} lang={lang} busy={busy !== null} exam={view.preview && <Exam key={`${view.seen} ${lang}`} project={id} at={i} lang={lang} disabled={busy !== null || !ready} />}
                  onApprove={() => void save({ clauses: kept.map((item, at) => (at === i ? { ...item, seen: view.seen } : item)) })}
                  onEdit={() => setWriting({ at: i, start: view.clause, line: null })}
                  onRemove={() => void save({ clauses: kept.filter((_, at) => at !== i) })}
                />
              )))}
            </ol>
            {writing?.at === null && <div ref={form} className="adding"><ClauseForm key={writing.line} lines={project.lines} start={writing.start} line={writing.line} busy={busy !== null} onSave={(clause) => void write(clause)} onCancel={() => setWriting(null)} /></div>}
            {error && <p className="note" role="alert">{error}</p>}
            {notice && <p className="note" role="status">{notice}</p>}
            {!writing && !isFull && (
              <div className="pair">
                <button className="plain" disabled={busy !== null || !ready} onClick={() => setWriting({ at: null, start: {}, line: null })}>Add a clause</button>
                <button className="plain" disabled={busy !== null || !ready} onClick={() => void suggest()}>{busy === "suggest" ? "Reading your terms…" : "Suggest clauses"}</button>
              </div>
            )}
            {isFull && <p className="fine">Five is the most. Longer checks lose people.</p>}
          </section>

          <Publish project={project} onProject={setProject} onOrigins={(origins) => save({ origins })} />
          {project.live && <CustomerResults results={project.results} />}
          <button className="text danger" onClick={() => void remove()}>Delete this document</button>
        </div>
      </main>
    </div>
  );
}

function Terms({ terms, withFigures, chosen, disabled, onPick }: { terms: string; withFigures: ReadonlySet<string>; chosen: ReadonlySet<string>; disabled: boolean; onPick: (line: string) => void }) {
  // The lines sit inside the text in order, so walking through it once keeps every character.
  return terms.split("\n").map((paragraph, i) => {
    const parts: { text: string; line: string | null }[] = [];
    let rest = paragraph;
    while (rest) {
      const next = [...withFigures].map((line) => ({ line, at: rest.indexOf(line) })).filter(({ at }) => at >= 0).sort((a, b) => a.at - b.at || b.line.length - a.line.length)[0];
      if (!next) { parts.push({ text: rest, line: null }); break; }
      if (next.at > 0) parts.push({ text: rest.slice(0, next.at), line: null });
      parts.push({ text: next.line, line: next.line });
      rest = rest.slice(next.at + next.line.length);
    }
    return (
      <p key={i}>{parts.map(({ text, line }, at) => (line === null ? <span key={at}>{text}</span> : chosen.has(line)
        ? <mark key={at}>{text}</mark>
        : (
          // A real button cannot wrap in the middle of a sentence.
          <span
            key={at} role="button" tabIndex={disabled ? -1 : 0} aria-disabled={disabled} className="line" onClick={() => { if (!disabled && !getSelection()?.toString()) onPick(line); }}
            onKeyDown={(event) => { if (!disabled && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onPick(line); } }}
          >{text}</span>
        )))}</p>
    );
  });
}

function Question({ view, lang, busy, exam, onApprove, onEdit, onRemove }: { view: ClauseView; lang: Shown; busy: boolean; exam: ReactNode; onApprove: () => void; onEdit: () => void; onRemove: () => void }) {
  const { clause, approved, problem, warnings, preview, answers } = view;
  const kind = KINDS[clause.kind];
  const said = preview?.[lang];
  return (
    <li data-approved={approved || undefined}>
      <h3>{kind.name}{clause.event && <span> when {EVENT_NAMES[clause.event]}</span>}</h3>
      {problem && <p className="note" role="alert">{problem}</p>}
      {said && answers && (
        <div className="said" lang={lang}>
          <p><span lang="en">Explains</span>{said.explain}</p>
          <p><span lang="en">Asks</span><strong>{said.first}</strong> <b lang="en">{money(answers.first)}</b></p>
          <p><span lang="en">If wrong</span>{said.reexplain}</p>
          <p><span lang="en">Then asks</span><strong>{said.retry}</strong> <b lang="en">{money(answers.retry)}</b></p>
        </div>
      )}
      {warnings.map((warning) => <p key={warning} className="note">{warning}</p>)}
      <div className="links">
        {approved ? <span className="done">✓ Approved</span> : preview && <button className="primary" disabled={busy} onClick={onApprove}>Approve</button>}
        <button disabled={busy} onClick={onEdit}>Change</button>
        <button disabled={busy} onClick={onRemove}>Remove</button>
      </div>
      {exam}
    </li>
  );
}

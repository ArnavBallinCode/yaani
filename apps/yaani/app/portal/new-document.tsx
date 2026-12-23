"use client";

import { useRouter } from "next/navigation";
import { useState, type DragEvent, type FormEvent } from "react";
import { MAX_FILE, type Clause, type ProjectView } from "@/lib/portal-view";
import { useReady } from "@/lib/use-ready";
import { api, messageOf } from "./api";

export function NewDocument({ first }: { first: boolean }) {
  const router = useRouter();
  const ready = useReady();
  const [company, setCompany] = useState("");
  const [terms, setTerms] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function read(file: File | undefined) {
    if (!file || busy) return;
    setError(null);
    if (file.size > MAX_FILE) return setError("That file is over 4 MB. Paste the terms instead.");
    setBusy("Reading the file…");
    try {
      const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
      if (!isPdf && !(file.type.startsWith("text/plain") || /\.(?:txt|md)$/i.test(file.name))) throw new Error("Use a PDF or a text file, or paste the terms.");
      setTerms(isPdf ? (await api<{ text: string }>("/text", "POST", file)).text : await file.text());
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(null);
    }
  }

  async function create(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy("Finding the clauses that cost money…");
    try {
      const project = await api<ProjectView>("/projects", "POST", { company, terms });
      // Suggestions are a head start. Without them the business picks clauses itself.
      await api<{ clauses: Clause[] }>(`/projects/${project.id}/suggest`, "POST")
        .then(({ clauses }) => api(`/projects/${project.id}`, "PATCH", { version: project.version, clauses: clauses.map((clause) => ({ clause })) }))
        .catch(() => null);
      router.push(`/portal/${project.id}`);
    } catch (cause) {
      setError(messageOf(cause));
      setBusy(null);
    }
  }

  const drop = (event: DragEvent) => {
    event.preventDefault();
    void read(event.dataTransfer.files[0]);
  };
  return (
    <form className="new" onSubmit={(event) => void create(event)} onDragOver={(event) => event.preventDefault()} onDrop={drop}>
      {first ? <h1>Add your terms</h1> : <h2>Add another document</h2>}
      <label htmlFor="company">Company name, as customers know it</label>
      <input id="company" value={company} onChange={(event) => setCompany(event.target.value)} maxLength={80} required minLength={2} autoComplete="organization" />
      <div className="over"><label htmlFor="terms">The terms</label>
        <label className="file"><input type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" disabled={busy !== null || !ready} onChange={(event) => { void read(event.target.files?.[0]); event.target.value = ""; }} />Upload a PDF or text file</label>
      </div>
      <textarea id="terms" value={terms} onChange={(event) => setTerms(event.target.value)} rows={12} required placeholder="Paste the terms here, or drop a file." />
      <p className="fine">Use the exact words your customers see. Yaani quotes them line by line. Your terms are sent to Sarvam to find clauses, and published ones are visible to anyone who opens your check.</p>
      {error && <p className="note" role="alert">{error}</p>}
      <button className="primary" disabled={busy !== null || !ready}>{busy ?? "Find clauses"}</button>
    </form>
  );
}

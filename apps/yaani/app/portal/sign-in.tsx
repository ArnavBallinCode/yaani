"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { portalText } from "@/lib/portal-text";
import type { SummaryLang } from "@/lib/summary-view";
import { useReady } from "@/lib/use-ready";
import { Snippet } from "../docs/examples";
import { api, messageOf } from "./api";

export function SignIn({ lang }: { lang: SummaryLang }) {
  const t = portalText[lang];
  const router = useRouter();
  const ready = useReady();
  const [mine, setMine] = useState<string | null>(null);
  const [given, setGiven] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await work();
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      setBusy(false);
    }
  }
  const create = () => run(async () => setMine((await api<{ key: string }>("/account", "POST")).key));
  const enter = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => {
      await api("/session", "POST", { key: given });
      router.refresh();
    });
  };

  if (mine) {
    return (
      <section>
        <h1>{t.save}</h1>
        <p className="lead">{t.saveSub}</p>
        <Snippet code={mine} label={t.key} />
        <button className="primary" onClick={() => router.refresh()}>{t.saved}</button>
      </section>
    );
  }
  return (
    <section>
      <h1>{t.title}</h1>
      <p className="lead">{t.lead}</p>
      <button className="primary" disabled={busy || !ready} onClick={() => void create()}>{t.create}</button>
      <p className="fine">{t.noEmail}</p>
      <form className="enter" onSubmit={enter}>
        <label htmlFor="portal-key">{t.have}</label>
        <div><input id="portal-key" type="password" autoComplete="current-password" placeholder="yp_…" value={given} onChange={(event) => setGiven(event.target.value)} /><button className="plain" disabled={busy || !given.trim()}>{t.signIn}</button></div>
      </form>
      {error && <p className="note" role="alert">{error}</p>}
    </section>
  );
}

export function SignOut({ lang }: { lang: SummaryLang }) {
  const router = useRouter();
  return <button className="text" onClick={() => void api("/session", "DELETE").finally(() => router.refresh())}>{portalText[lang].signOut}</button>;
}

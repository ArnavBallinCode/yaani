"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useReady } from "@/lib/use-ready";
import { Snippet } from "../docs/examples";
import { api, messageOf } from "./api";

export function SignIn() {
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
        <h1>Save your portal key</h1>
        <p className="lead">This is the only way back to your documents from another browser. We can&apos;t show it again or reset it.</p>
        <Snippet code={mine} label="Portal key" />
        <button className="primary" onClick={() => router.refresh()}>I&apos;ve saved it</button>
      </section>
    );
  }
  return (
    <section>
      <h1>Put a Yaani check on your own terms</h1>
      <p className="lead">Add your terms, pick the clauses that cost money, and approve the questions. You get a site key for your website.</p>
      <button className="primary" disabled={busy || !ready} onClick={() => void create()}>Create a portal key</button>
      <p className="fine">No email or password. The key is your sign-in.</p>
      <form className="enter" onSubmit={enter}>
        <label htmlFor="portal-key">Already have a key?</label>
        <div><input id="portal-key" type="password" autoComplete="current-password" placeholder="yp_…" value={given} onChange={(event) => setGiven(event.target.value)} /><button className="plain" disabled={busy || !given.trim()}>Sign in</button></div>
      </form>
      {error && <p className="note" role="alert">{error}</p>}
    </section>
  );
}

export function SignOut() {
  const router = useRouter();
  return <button className="text" onClick={() => void api("/session", "DELETE").finally(() => router.refresh())}>Sign out</button>;
}

"use client";

import { useState, type FormEvent } from "react";
import type { ProjectView } from "@/lib/portal-view";
import { formSnippet, verifySnippet } from "@/lib/snippets";
import { Snippet } from "../../docs/examples";
import { api, messageOf } from "../api";

export function Publish({ project, onProject, onOrigins }: { project: ProjectView; onProject: (project: ProjectView) => void; onOrigins: (origins: string[]) => Promise<boolean> }) {
  const { live, clauses, id } = project;
  const [address, setAddress] = useState("");
  const [secret, setSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const waiting = clauses.filter(({ approved }) => !approved).length;
  const isReady = clauses.length > 0 && waiting === 0;

  async function add(event: FormEvent) {
    event.preventDefault();
    if (address.trim() && await onOrigins([...project.origins, address])) setAddress("");
  }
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
  const publish = () => run(async () => {
    const result = await api<{ project: ProjectView; secret: string | null }>(`/projects/${id}/publish`, "POST", { version: project.version });
    onProject(result.project);
    if (result.secret) setSecret(result.secret);
  });
  const renew = () => run(async () => {
    if (confirm("Make a new secret? The old one stops working at once, so update your server straight away.")) setSecret((await api<{ secret: string }>(`/projects/${id}/secret`, "POST")).secret);
  });

  return (
    <section aria-labelledby="publish-title">
      <h2 id="publish-title">Put it on your website</h2>
      <form className="enter" onSubmit={(event) => void add(event)}>
        <label htmlFor="address">Websites that may show this check</label>
        {project.origins.length > 0 && (
          <ul className="origins">{project.origins.map((origin) => <li key={origin}>{origin}<button type="button" className="text" aria-label={`Remove ${origin}`} onClick={() => void onOrigins(project.origins.filter((other) => other !== origin))}>Remove</button></li>)}</ul>
        )}
        <div><input id="address" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="https://www.yourcompany.in" inputMode="url" autoCapitalize="none" /><button className="plain" disabled={!address.trim()}>Add</button></div>
      </form>
      {(!live || live.changed) && (
        <button className="primary" disabled={busy || !isReady} onClick={() => void publish()}>{busy ? "Publishing…" : live ? "Publish changes" : "Publish and get a site key"}</button>
      )}
      {!isReady && <p className="fine">{clauses.length === 0 ? "Add a clause first." : `Approve ${waiting === 1 ? "the last question" : `${waiting} more questions`} first.`}</p>}
      {live?.changed && <p className="fine">Visitors still see the version you published before.</p>}
      {error && <p className="note" role="alert">{error}</p>}
      {live && (
        <div className="live">
          <p><strong>It&apos;s live.</strong> <a href={`/try/${live.siteKey}`} target="_blank" rel="noopener">Try it as a customer</a></p>
          {live.origins.length === 0 && <p className="note">Add your website&apos;s address and publish again, or the check won&apos;t open there.</p>}
          <Snippet code={formSnippet(live.siteKey)} label="In your page" />
          {secret
            ? <><p className="note" role="status">Copy the secret now. It won&apos;t be shown again.</p><Snippet code={`YAANI_SECRET=${secret}\nDOC_ID=${live.docId}\nDOC_HASH=${live.docHash}`} label="On your server" /></>
            : <><Snippet code={`DOC_ID=${live.docId}\nDOC_HASH=${live.docHash}`} label="On your server" /><button className="text" disabled={busy} onClick={() => void renew()}>Lost the secret? Make a new one</button></>}
          <details><summary>Check the agreement on your server</summary><p>A locked button can be bypassed in the browser. Your server decides, using this.</p><Snippet code={verifySnippet} label="Node.js" /></details>
        </div>
      )}
    </section>
  );
}

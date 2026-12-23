import type { Metadata } from "next";
import { listProjects, ownerOf } from "@/lib/portal";
import { portalKey } from "@/lib/portal-http";
import { store } from "@/lib/store";
import { NewDocument } from "./new-document";
import { SignIn, SignOut } from "./sign-in";
import "../docs/docs.css";
import "./portal.css";

export const metadata: Metadata = { title: "Developer portal | Yaani", description: "Add your terms, approve the questions and get a site key." };
export const dynamic = "force-dynamic";

export default async function Portal() {
  const db = store();
  const owner = await ownerOf(db, await portalKey()).catch(() => null);
  const projects = owner ? await listProjects(db, owner) : [];
  return (
    <div className="site portal">
      <header className="nav">
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        <nav><a href="/docs">Docs</a>{owner && <SignOut />}</nav>
      </header>
      <main className="start">
        {owner ? (
          <>
            {projects.length > 0 && (
              <section>
                <h1>Your documents</h1>
                <ul className="rows">
                  {projects.map(({ id, company, isLive }) => <li key={id}><a href={`/portal/${id}`}><strong>{company}</strong><span>{isLive ? "Live" : "Draft"}</span></a></li>)}
                </ul>
              </section>
            )}
            <NewDocument first={projects.length === 0} />
          </>
        ) : <SignIn />}
      </main>
    </div>
  );
}

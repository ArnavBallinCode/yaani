import type { Metadata } from "next";
import { homeText } from "@/lib/home-text";
import { listProjects, ownerOf } from "@/lib/portal";
import { portalKey } from "@/lib/portal-http";
import { portalText } from "@/lib/portal-text";
import { siteLang } from "@/lib/site-lang";
import { SUMMARY_LANGS } from "@/lib/summary-view";
import { store } from "@/lib/store";
import { AskTab } from "../ask-tab";
import { Menu } from "../menu";
import { SiteLangs } from "../langs";
import { Welcome } from "../welcome";
import { NewDocument } from "./new-document";
import { SignIn, SignOut } from "./sign-in";
import "../docs/docs.css";
import "./portal.css";

export const metadata: Metadata = { title: "Developer portal | Yaani", description: "Add your terms, approve the questions and get a site key." };
export const dynamic = "force-dynamic";

export default async function Portal() {
  const { lang, picked } = await siteLang();
  const t = portalText[lang];
  const db = store();
  const owner = await ownerOf(db, await portalKey()).catch(() => null);
  const projects = owner ? await listProjects(db, owner) : [];
  return (
    <div className="site portal" lang={lang}>
      <Welcome lang={lang} isChosen={picked !== null} place="portal" />
      <header className="nav">
        <AskTab lang={lang} langs={SUMMARY_LANGS} />
        <a className="wordmark" href="/"><mark>yaani</mark></a>
        {owner && <nav><SignOut lang={lang} /></nav>}
        <SiteLangs lang={lang} label={homeText[lang].language} />
        <Menu lang={lang} />
      </header>
      <main className="start">
        {owner ? (
          <>
            {projects.length > 0 && (
              <section>
                <h1>{t.yours}</h1>
                <ul className="rows">
                  {projects.map(({ id, company, isLive }) => <li key={id}><a href={`/portal/${id}`}><strong>{company}</strong><span>{isLive ? t.live : t.draft}</span></a></li>)}
                </ul>
              </section>
            )}
            <NewDocument lang={lang} first={projects.length === 0} />
          </>
        ) : <SignIn lang={lang} />}
      </main>
    </div>
  );
}

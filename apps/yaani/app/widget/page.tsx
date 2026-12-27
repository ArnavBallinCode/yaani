import type { Metadata } from "next";
import { checkWords } from "@/lib/check-words";
import { docFor } from "@/lib/docs";
import { langsOf } from "@/lib/lines";
import { siteLang } from "@/lib/site-lang";
import { siteFor } from "@/lib/sites";
import { store } from "@/lib/store";
import { Widget } from "./widget";

export const metadata: Metadata = { title: "Yaani", robots: { index: false } };

export default async function WidgetPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { k, o, demo } = await searchParams;
  const db = store();
  const site = await siteFor(db, k);
  const doc = site && await docFor(db, site.docId);
  if (!site || !doc || typeof o !== "string" || !site.origins.includes(o)) {
    return <main className="widget"><p className="note">This website isn&apos;t set up to use Yaani.</p></main>;
  }
  const langs = langsOf(site.docId);
  const saved = (await siteLang()).picked;
  const picked = langs.find((lang) => lang === saved) ?? null;
  return <Widget sitekey={k as string} docId={site.docId} company={doc.pub.company} isSample={doc.pub.fictional} questions={doc.fixture.steps.filter(({ kind }) => kind === "check").length} parent={o} isDemo={demo === "1"} langs={langs} picked={picked} opening={await checkWords(picked ?? "en")} />;
}

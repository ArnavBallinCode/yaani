import type { Metadata } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import { docFor } from "@/lib/docs";
import { isPortalKey, siteFor } from "@/lib/sites";
import { store } from "@/lib/store";
import { TryForm } from "./try-form";
import "./try.css";

export const metadata: Metadata = { title: "Try the check | Yaani", robots: { index: false } };
export const dynamic = "force-dynamic";

/** A published check beside its terms, as a customer would meet it. */
export default async function Try({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const db = store();
  const site = isPortalKey(key) ? await siteFor(db, key) : null;
  const doc = site && await docFor(db, site.docId);
  if (!doc) notFound();
  return (
    <>
      <header className="sample-note">This is a test page for {doc.pub.company}. Nothing you do here is sent to them.</header>
      <main className="site trying">
        <article data-yaani-terms>
          <h1>{doc.pub.company}</h1>
          {doc.pub.terms.split("\n").map((line, i) => <p key={i}>{line}</p>)}
        </article>
        <TryForm siteKey={key} />
      </main>
      <Script src="/v1.js" />
    </>
  );
}

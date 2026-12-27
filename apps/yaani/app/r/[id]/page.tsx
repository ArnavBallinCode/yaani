import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { checkWords } from "@/lib/check-words";
import { docFor } from "@/lib/docs";
import { resultOf } from "@/lib/engine";
import { linesFor } from "@/lib/lines";
import { deleteReceipt, readReceipt } from "@/lib/service";
import { store } from "@/lib/store";
import { htmlLang } from "@/lib/summary-view";

export const metadata: Metadata = { title: "Your Yaani receipt", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

const rupees = (value: number) => `₹${new Intl.NumberFormat("en-IN").format(value)}`;

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const receipt = await readReceipt(store(), id);
  if (!receipt) notFound();
  const { docId, lang, guess, status, points, completedAt } = receipt;
  const { receipt: t } = await checkWords(lang);
  const doc = await docFor(store(), docId);
  if (!doc) notFound();
  const truth = doc.fixture.steps.find((step) => step.kind === "guess")?.truth ?? null;
  const result = resultOf(doc, { lang, guess }, null, null);

  async function remove() {
    "use server";
    await deleteReceipt(store(), id);
    redirect("/r/deleted");
  }

  return (
    <main className="receipt" lang={htmlLang(lang)}>
      <span className="wordmark"><mark>yaani</mark></span>
      <h1>{status === "passed" ? result.headline : t.unfinished}</h1>
      <dl className="facts">
        {truth !== null && <div><dt>{t.guessed}</dt><dd>{guess === null ? "–" : rupees(guess)}</dd></div>}
        {truth !== null && <div data-main><dt>{t.actual}</dt><dd>{rupees(truth)}</dd></div>}
        {result.facts.map(({ id: fact, label, value }) => <div key={fact}><dt>{label}</dt><dd>{value}</dd></div>)}
        {points.map(({ id: point, misses, status: outcome }) => (
          <div key={point}>
            <dt>{linesFor(doc, lang).step(point)}</dt>
            <dd>{outcome !== "passed" ? t.help : misses === 0 ? t.first : t.second}</dd>
          </div>
        ))}
      </dl>
      <p className="fine">{doc.pub.company}. {new Intl.DateTimeFormat(`${htmlLang(lang)}-IN`, { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(completedAt)}. {doc.pub.fictional && `${t.sample} `}{t.proof}</p>
      <p className="fine">{t.private}</p>
      <form action={remove}><button className="plain">{t.remove}</button></form>
    </main>
  );
}

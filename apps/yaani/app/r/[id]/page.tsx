import type { Metadata } from "next";
import { publicDocs } from "@yaani/core";
import { serverFixtures } from "@yaani/core/server";
import { notFound, redirect } from "next/navigation";
import { resultOf } from "@/lib/engine";
import { deleteReceipt, readReceipt } from "@/lib/service";
import { store } from "@/lib/store";
import { receiptText } from "@/lib/ui-text";

export const metadata: Metadata = { title: "Your Yaani receipt", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

const rupees = (value: number) => `₹${new Intl.NumberFormat("en-IN").format(value)}`;

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const receipt = await readReceipt(store(), id);
  if (!receipt) notFound();
  const { docId, lang, guess, status, points, completedAt } = receipt;
  const t = receiptText[lang];
  const doc = publicDocs[docId];
  const truth = serverFixtures[docId].steps.find((step) => step.kind === "guess")!.truth;
  const result = resultOf({ docId, lang, guess }, null, "");

  async function remove() {
    "use server";
    await deleteReceipt(store(), id);
    redirect("/r/deleted");
  }

  return (
    <main className="receipt" lang={lang}>
      <span className="wordmark"><mark>yaani</mark></span>
      <h1>{status === "passed" ? result.headline : t.unfinished}</h1>
      <dl className="facts">
        <div><dt>{t.guessed}</dt><dd>{guess === null ? "–" : rupees(guess)}</dd></div>
        <div data-main><dt>{t.actual}</dt><dd>{rupees(truth)}</dd></div>
        {result.facts.map(({ id: fact, label, value }) => <div key={fact}><dt>{label}</dt><dd>{value}</dd></div>)}
        {points.map(({ id: point, misses, status: outcome }) => (
          <div key={point}>
            <dt>{doc.steps.find((step) => step.id === point)!.label.text[lang]}</dt>
            <dd>{outcome !== "passed" ? t.help : misses === 0 ? t.first : t.second}</dd>
          </div>
        ))}
      </dl>
      <p className="fine">{doc.company}. {new Intl.DateTimeFormat(`${lang}-IN`, { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(completedAt)}. {t.sample}</p>
      <p className="fine">{t.private}</p>
      <form action={remove}><button className="plain">{t.remove}</button></form>
    </main>
  );
}

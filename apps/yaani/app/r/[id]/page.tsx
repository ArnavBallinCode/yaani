import type { Metadata } from "next";
import { publicDocs } from "@yaani/core";
import { serverFixtures } from "@yaani/core/server";
import { notFound, redirect } from "next/navigation";
import { resultOf } from "@/lib/engine";
import { deleteReceipt, readReceipt } from "@/lib/service";
import { store } from "@/lib/store";

export const metadata: Metadata = { title: "Your Yaani receipt", robots: { index: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";

const rupees = (value: number) => `₹${new Intl.NumberFormat("en-IN").format(value)}`;

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const receipt = await readReceipt(store(), id);
  if (!receipt) notFound();
  const { docId, lang, guess, status, points, completedAt } = receipt;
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
      <h1>{status === "passed" ? result.headline : lang === "hi" ? "इस पर किसी इंसान से बात करना बाकी है।" : "This one still needs a talk with a person."}</h1>
      <dl className="facts">
        <div><dt>{lang === "hi" ? "आपका अंदाज़ा" : "You guessed"}</dt><dd>{guess === null ? "–" : rupees(guess)}</dd></div>
        <div data-main><dt>{lang === "hi" ? "असल में" : "What it really is"}</dt><dd>{rupees(truth)}</dd></div>
        {result.facts.map(({ id: fact, label, value }) => <div key={fact}><dt>{label}</dt><dd>{value}</dd></div>)}
        {points.map(({ id: point, misses, status: outcome }) => (
          <div key={point}>
            <dt>{doc.steps.find((step) => step.id === point)!.label.text[lang]}</dt>
            <dd>{outcome !== "passed" ? (lang === "hi" ? "मदद चाहिए" : "Needs help") : misses === 0 ? (lang === "hi" ? "पहली बार में सही" : "Right first time") : (lang === "hi" ? "दूसरी बार में सही" : "Right second time")}</dd>
          </div>
        ))}
      </dl>
      <p className="fine">{doc.company}. {new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Kolkata" }).format(completedAt)}. {lang === "hi" ? "ये कंपनी सिर्फ़ नमूना है। ये रसीद बताती है कि आपने क्या समझा। ये कानूनी सबूत नहीं है।" : "Sample company, not real. This receipt shows what you understood. It isn't legal proof."}</p>
      <p className="fine">{lang === "hi" ? "आपने जो बोला या लिखा, वो यहाँ नहीं रखा गया है।" : "What you said or typed isn't kept here."}</p>
      <form action={remove}><button className="plain">{lang === "hi" ? "रसीद मिटाएँ" : "Delete this receipt"}</button></form>
    </main>
  );
}

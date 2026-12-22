import type { Metadata } from "next";
import { siteFor } from "@/lib/sites";
import { Widget } from "./widget";

export const metadata: Metadata = { title: "Yaani", robots: { index: false } };

export default async function WidgetPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { k, o, demo } = await searchParams;
  const site = siteFor(k);
  if (!site || typeof o !== "string" || !site.origins.includes(o)) {
    return <main className="widget"><p className="note">This website isn&apos;t set up to use Yaani.</p></main>;
  }
  return <Widget sitekey={k as string} docId={site.docId} parent={o} isDemo={demo === "1"} />;
}

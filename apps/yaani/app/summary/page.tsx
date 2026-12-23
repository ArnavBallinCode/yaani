import type { Metadata } from "next";
import { SummaryPanel } from "./panel";

export const metadata: Metadata = { title: "Yaani summary", robots: { index: false } };

/** Any website, or the extension, may show this. It holds nothing private and can never give a pass. */
export default async function SummaryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { o } = await searchParams;
  const allowed = typeof o === "string" && /^(https:\/\/[^/]+|http:\/\/localhost(:\d+)?|chrome-extension:\/\/[a-p]{32})$/.test(o);
  return allowed ? <SummaryPanel parent={o} /> : <main className="widget"><p className="note">Open this from a website or the Yaani extension.</p></main>;
}

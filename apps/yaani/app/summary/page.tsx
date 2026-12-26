import type { Metadata } from "next";
import { SummaryPanel } from "./panel";

export const metadata: Metadata = { title: "Yaani summary", robots: { index: false } };

function allowedOrigin(value: string): boolean {
  if (/^chrome-extension:\/\/[a-p]{32}$/.test(value)) return true;
  if (!URL.canParse(value)) return false;
  const { origin, protocol, hostname } = new URL(value);
  return origin === value && (protocol === "https:" ||
    (protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(hostname)));
}

/** Any website, or the extension, may show this. It holds nothing private and can never give a pass. */
export default async function SummaryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { o, pasted } = await searchParams;
  const allowed = typeof o === "string" && allowedOrigin(o);
  return allowed ? <SummaryPanel parent={o} pasted={pasted === "1"} /> : <main className="widget"><p className="note">Open this from a website or the Yaani extension.</p></main>;
}

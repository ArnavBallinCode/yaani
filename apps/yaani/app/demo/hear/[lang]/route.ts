import { readFile } from "node:fs/promises";
import { SUMMARY_LANGS } from "@/lib/summary-view";

// Publish only the sample's fee explanation. All assessment recordings stay session-scoped.
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => SUMMARY_LANGS.map(lang => ({ lang }));

export async function GET(_: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!SUMMARY_LANGS.some(code => code === lang)) return new Response(null, { status: 404 });
  const file = await readFile(`audio/${lang}/loan.reveal_wrong.mp3`);
  return new Response(new Uint8Array(file), { headers: { "Content-Type": "audio/mpeg" } });
}

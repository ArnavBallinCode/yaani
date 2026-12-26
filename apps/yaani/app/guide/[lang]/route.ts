import { captions, guideText } from "@/lib/guide";
import type { SummaryLang } from "@/lib/summary-view";

const isLang = (lang: string): lang is SummaryLang => Object.hasOwn(guideText, lang);

/** The guide's captions, at /guide/en, /guide/hi and /guide/mr. */
export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) return new Response("Not found", { status: 404 });
  return new Response(captions(lang), { headers: { "Content-Type": "text/vtt; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}

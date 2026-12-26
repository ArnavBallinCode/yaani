import { homeText } from "@/lib/home-text";
import { resultsFor, type Results } from "@/lib/results";
import { store } from "@/lib/store";
import type { SummaryLang } from "@/lib/summary-view";

/** Fewer checks than this say nothing about how well it works. */
const ENOUGH = 20;

/** How often the first guess on the sample loan was right, and how often both answers were right after the explanation. */
export async function Counted({ lang }: { lang: SummaryLang }) {
  const results: Results | null = await resultsFor(store(), "demo_loan", "udaan-loan-v1").catch((error: unknown) => {
    console.error("The counts could not be read:", error instanceof Error ? error.message : "unknown error");
    return null;
  });
  if (!results || results.finished < ENOUGH) return null;
  return <p className="counted">{homeText[lang].counted(results)}</p>;
}

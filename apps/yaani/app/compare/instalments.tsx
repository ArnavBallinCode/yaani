import { guideText } from "@/lib/compare-guide-text";
import type { LoanTiming } from "@/lib/compare-view";
import { addMonths, dayText } from "@/lib/day";
import { loanPlanText } from "@/lib/loan-plan-text";
import { money } from "@/lib/own-offer";
import type { SummaryLang } from "@/lib/summary-view";
import { StartBox } from "./start-box";
import type { GuideState } from "./use-guide";

/** What reaches the person beside what they pay back, as a picture, and when the last instalment is. */
export function Instalments({ lang, loan: { got, total, cost, months, first: printed }, guide }: { lang: SummaryLang; loan: LoanTiming; guide: GuideState }) {
  const t = loanPlanText[lang].picture;
  const first = printed ?? guide.start;
  // Without a month there is nothing to count from.
  const last = months === 1 ? t.once : first && first.length >= 7 ? dayText(addMonths(first, months - 1), lang) : t.after(months - 1);
  return (
    <div className="times">
      {got !== null && (
        <div className="sizes" aria-hidden="true">
          <span className="gets" style={{ width: `${(got / total) * 100}%` }}>{t.reaches}</span>
          <span className="pays">{t.back}</span>
        </div>
      )}
      <dl>
        {got !== null && <div><dt>{t.reaches}</dt><dd>{money(got)}</dd></div>}
        <div><dt>{t.back}</dt><dd>{money(total)}</dd></div>
        {got !== null && <div><dt>{t.cost}</dt><dd>{money(cost)}</dd></div>}
        <div><dt>{t.last}</dt><dd>{last}</dd></div>
      </dl>
      {!printed && months > 1 && <StartBox label={loanPlanText[lang].firstLabel} go={guideText[lang].startGo} guide={guide} />}
    </div>
  );
}

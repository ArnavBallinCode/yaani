import { priceLoan } from "./loan";
import { line } from "./summary";
import { money } from "./loan-text";
import { ServiceError } from "./service";
import type { SummaryLang } from "./summary-view";

export function compareOffers(input: Record<string, unknown>) {
  const lang = input.lang as SummaryLang;
  const offers = [input.a, input.b].map((raw) => {
    if (!raw || typeof raw !== "object") throw new ServiceError("bad_request", 400);
    const { borrowed, received, months, instalment } = raw as Record<string, number>;
    const priced = priceLoan({ lang, borrowed, received, months, instalment });
    if ("problem" in priced) throw new ServiceError("bad_request", 400);
    return {
      received: received!,
      months: months!,
      instalment: instalment!,
      borrowed: borrowed!,
      cost: priced.cost.cost,
      paid: priced.cost.paid,
      voice: priced.lines[0]!,
    };
  });
  const a = offers[0]!,
    b = offers[1]!;
  const delta = a.received === b.received ? (Math.round(b.cost * 100) - Math.round(a.cost * 100)) / 100 : null;
  const cheaper = delta && delta > 0 ? "A" : "B",
    amount = money(Math.abs(delta ?? 0));
  const explanation = {
    en:
      delta === null
        ? "Different amounts reach your bank. Compare the costs separately."
        : delta === 0
          ? "Both offers cost the same overall."
          : `For the same amount received, ${cheaper} costs ${amount} less in total.`,
    hi:
      delta === null
        ? "खाते में अलग रकम आती है। दोनों की लागत अलग से देखें।"
        : delta === 0
          ? "दोनों की कुल लागत बराबर है।"
          : `समान रकम मिलने पर ${cheaper} की कुल लागत ${amount} कम है।`,
    mr:
      delta === null
        ? "खात्यात वेगवेगळ्या रकमा येतात. दोन्ही खर्च वेगळे पाहा."
        : delta === 0
          ? "दोन्हींचा एकूण खर्च सारखा आहे."
          : `समान रक्कम मिळाल्यास ${cheaper} चा एकूण खर्च ${amount} ने कमी आहे.`,
  }[lang];
  return { a, b, delta, summary: line(lang, "A / B", explanation) };
}
export type Comparison = ReturnType<typeof compareOffers>;

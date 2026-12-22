import type { DocId } from "@yaani/core";
import { serverFixtures } from "@yaani/core/server";

/** Words that point to a line of the terms. A question gets the exact line, never a made-up answer. */
const LOOKUP: Readonly<Record<DocId, readonly (readonly [RegExp, string])[]>> = {
  "udaan-loan-v1": [
    [/cancel|return|cooling|रद्द|वापस/i, "coolingOffDays"],
    [/early|close|before|जल्दी|बंद/i, "closePercent"],
    [/interest|rate|percent|ब्याज|byaj/i, "interest"],
    [/late|miss|delay|चूक|देर|लेट/i, "lateCharge"],
    [/instal|emi|month|किस्त|महीन/i, "instalment"],
    [/fee|charge|cut|फ़ीस|फीस|कट/i, "fee"],
  ],
  "dumroo-gym-v1": [
    [/renew|expire|notice|आगे बढ़|रिन्यू/i, "renewalMonths"],
    [/cancel|leav|stop|छोड़|बंद/i, "leavePercent"],
    [/join|जॉइन/i, "joiningFee"],
    [/minimum|term|how long|कितने महीने/i, "termMonths"],
    [/month|fee|महीन|फ़ीस|फीस/i, "monthlyFee"],
  ],
};

export function answerQuestion(docId: DocId, text: string): string[] {
  const fact = LOOKUP[docId].find(([pattern]) => pattern.test(text))?.[1];
  return fact ? serverFixtures[docId].facts[fact]!.quotes.map((quote) => quote.text) : [];
}

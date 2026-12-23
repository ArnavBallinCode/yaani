import type { DocId } from "@yaani/core";
import { serverFixtures } from "@yaani/core/server";

/** Words that point to a line of the terms. A question gets the exact line, never a made-up answer. */
const LOOKUP: Readonly<Record<DocId, readonly (readonly [RegExp, string])[]>> = {
  "udaan-loan-v1": [
    [/cancel|return|cooling|रद्द|वापस|परत/i, "coolingOffDays"],
    [/early|close|before|जल्दी|बंद|लवकर/i, "closePercent"],
    [/interest|rate|percent|ब्याज|byaj|व्याज|टक्के/i, "interest"],
    [/late|miss|delay|चूक|देर|लेट|चुक|उशीर|उशिर|दंड/i, "lateCharge"],
    [/instal|emi|month|किस्त|महीन|हप्त|महिन/i, "instalment"],
    [/fee|charge|cut|फ़ीस|फीस|कट|फी|काप/i, "fee"],
  ],
  "dumroo-gym-v1": [
    [/renew|expire|notice|आगे बढ़|रिन्यू|पुढे चालू/i, "renewalMonths"],
    [/cancel|leav|stop|छोड़|बंद|सोड|रद्द/i, "leavePercent"],
    [/join|जॉइन/i, "joiningFee"],
    [/minimum|term|how long|कितने महीने|कमीत कमी|किती महिने/i, "termMonths"],
    [/month|fee|महीन|फ़ीस|फीस|महिन|फी/i, "monthlyFee"],
  ],
};

export function answerQuestion(docId: DocId, text: string): string[] {
  const fact = LOOKUP[docId].find(([pattern]) => pattern.test(text))?.[1];
  return fact ? serverFixtures[docId].facts[fact]!.quotes.map((quote) => quote.text) : [];
}

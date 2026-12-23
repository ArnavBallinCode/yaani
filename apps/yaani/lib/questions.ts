import type { SampleId } from "@yaani/core";
import type { CheckDoc } from "@yaani/core/server";
import { isSample } from "./docs";

/** Words that point to a line of the terms. A question gets the exact line, never a made-up answer. */
const LOOKUP: Readonly<Record<SampleId, readonly (readonly [RegExp, string])[]>> = {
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

/** The lines that answer a question. `asked` is the lines being checked: a document from the portal has no word list, so it shows those again. */
export function answerQuestion({ fixture }: CheckDoc, text: string, asked: readonly string[]): readonly string[] {
  if (!isSample(fixture.id)) return asked;
  const fact = LOOKUP[fixture.id].find(([pattern]) => pattern.test(text))?.[1];
  return fact ? fixture.facts[fact]!.quotes.map((quote) => quote.text) : [];
}

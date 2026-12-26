import type { Loan } from "@yaani/core";
import { money } from "./loan-text";
import { ownOfferText } from "./own-offer-text";
import { asksIn, type Ask } from "./practice-call";
import type { SummaryLang } from "./summary-view";

export const difference = (loan: Loan) => money((Math.round(loan.borrowed * 100) - Math.round(loan.received * 100)) / 100);

/** Only the four confirmed figures, never numbers from the question or an unconfirmed document. */
export function negotiationReply(loan: Loan, lang: SummaryLang, line: string) {
  const asked = asksIn(line);
  const waive = /\b(?:waiv\w*|reduc\w*|discount|lower)\b|छूट|माफ|सवलत|कमी कर|कम कर/i.test(line);
  const t = ownOfferText[lang].answers;
  const answers: Record<Ask, string> = {
    // A difference alone can't tell us which fees are included, even when it is zero.
    fee: `${money(loan.borrowed)} − ${money(loan.received)} = ${difference(loan)}. ` + {
      en: "Ask for the breakdown in writing.",
      hi: "हर कटौती का विवरण लिखकर माँगें।",
      mr: "प्रत्येक कपातीचा तपशील लेखी मागा.",
    }[lang],
    received: t.received.replace("{amount}", money(loan.received)),
    total: t.total.replace("{amount}", money((Math.round(loan.instalment * 100) * loan.months) / 100)).replace("{months}", String(loan.months)),
  };
  const reply = asked.map((ask) => answers[ask]);
  if (waive) reply.push({
    en: "Only the lender can agree to a change. Try the waiver request below and ask for a revised quote in writing.",
    hi: "सिर्फ़ ऋणदाता बदलाव मंज़ूर कर सकता है। नीचे छूट का अनुरोध चुनें और नया प्रस्ताव लिखित में माँगें।",
    mr: "बदल फक्त कर्जदाता मंजूर करू शकतो. खाली सवलत मागा आणि नवा प्रस्ताव लेखी घ्या.",
  }[lang]);
  return { asked, text: reply.join(" ") };
}

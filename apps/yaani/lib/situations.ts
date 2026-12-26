// Four made-up offers to practise with. Sarvam Cowork drafted the agent's words. The figures, the sample terms and what counts as a question are ours.
import { money } from "./own-offer";
import { asksIn, HOW_MUCH, plain } from "./practice-call";
import type { SummaryLang } from "./summary-view";
import lines from "./situation-lines.json";

export const SITUATIONS = ["loan_app", "gold", "phone", "insurance"] as const;
export type SituationId = (typeof SITUATIONS)[number];
export type SituationAsk = "fee" | "received" | "total" | "missed" | "returned" | "price" | "premium" | "choice";

interface Situation {
  readonly company: string;
  /** In the order of Cowork's answer1, answer2 and answer3. */
  readonly asks: readonly [SituationAsk, SituationAsk, SituationAsk];
  /** What goes into the gaps in Cowork's lines. */
  readonly gaps: Readonly<Record<string, string>>;
  readonly terms: Partial<Readonly<Record<SituationAsk, string>>>;
}

/** The space can't break, so an amount stays on one line. */
const printed = (rupees: number) => `Rs.\u00a0${rupees.toLocaleString("en-IN")}`;

function loanApp(): Situation {
  const [loan, fee, total, days] = [10_000, 1_800, 11_200, 30];
  const received = loan - fee;
  return {
    company: "Jaldi Sample Credit", asks: ["fee", "received", "total"],
    gaps: { loan: money(loan), fee: money(fee), received: money(received), total: money(total), days: String(days) },
    terms: {
      fee: `A processing fee of ${printed(fee)} will be deducted before the loan is paid out.`,
      received: `The borrower will receive ${printed(received)} in their bank account.`,
      total: `The borrower must repay ${printed(total)} within ${days} days.`,
    },
  };
}

function gold(): Situation {
  const [loan, total, months, days] = [60_000, 66_600, 6, 7];
  return {
    company: "Kesar Sample Gold Loans", asks: ["total", "missed", "returned"],
    gaps: { loan: money(loan), total: money(total), months: String(months), days: String(days) },
    terms: {
      total: `The borrower must repay ${printed(total)} at the end of ${months} months.`,
      missed: "If the borrower does not repay on time, the lender may give notice and sell the pledged gold.",
      returned: `The pledged gold will be returned within ${days} working days of full repayment.`,
    },
  };
}

function phone(): Situation {
  const [price, instalment, months, fee] = [17_200, 3_000, 6, 499];
  const total = instalment * months + fee;
  return {
    company: "Tara Sample Mobiles", asks: ["fee", "total", "price"],
    gaps: { price: money(price), fee: money(fee), total: money(total), months: String(months) },
    terms: {
      fee: `A processing fee of ${printed(fee)} is payable with the first instalment.`,
      total: `The buyer pays ${months} monthly instalments of ${printed(instalment)} and the processing fee, ${printed(total)} in all.`,
      price: `The price of the phone for full payment in cash is ${printed(price)}.`,
    },
  };
}

function insurance(): Situation {
  const [loan, premium] = [100_000, 4_200];
  const received = loan - premium;
  return {
    company: "Neel Sample Finance", asks: ["premium", "choice", "received"],
    gaps: { loan: money(loan), premium: money(premium), received: money(received) },
    terms: {
      premium: `An insurance premium of ${printed(premium)} will be deducted from the loan amount.`,
      choice: "Insurance is optional. The loan does not depend on it.",
      received: `The borrower will receive ${printed(received)} in their bank account.`,
    },
  };
}

export const situations: Readonly<Record<SituationId, Situation>> = { loan_app: loanApp(), gold: gold(), phone: phone(), insurance: insurance() };

/** One of Cowork's lines, with our figures in its gaps. */
export function lineOf(id: SituationId, lang: SummaryLang, line: keyof (typeof lines)["gold"]["en"]): string {
  return lines[id][lang][line].replace(/\{(\w+)\}/g, (_, gap: string) => {
    const value = situations[id].gaps[gap];
    if (value === undefined) throw new Error(`${id} has nothing for {${gap}}`);
    return value;
  });
}

const ALTOGETHER = /\b(?:total|altogether|in all|overall)\b|कुल|एकूण/;
const MISSED = /\b(?:miss|missed|late|delay|delayed|default|sell|sold|auction)\b|(?:can't|cannot|can not|don't|do not|unable to) (?:re)?pay|छूट|देर|बेच|नीलाम|(?:^|\s)(?:नहीं|न|ना) (?:चुका|भर|दे)|चुकल|चुकव|उशीर|विक(?:ता|णार|ाल|ून|ली|लं|ले)|लिलाव|भरता (?:आल|आले) नाही|नाही भर/;
/** Marathi "परतफेड" is repaying, not getting something back. */
const BACK = /\b(?:back|return|returned|release|released)\b|वापस|वापिस|लौट|परत(?!फेड)/;
const GOLD = /\b(?:gold|jewel\w*|ornaments?)\b|सोन|गहन|जेवर|दागिन/;
const WHEN = /\b(?:when|how soon|how long|how many days)\b|कब|कितने दिन|केव्हा|कधी|किती दिवस/;
const CASH = /\b(?:cash|upfront|outright|full payment|pay in full|in one go)\b|नकद|कैश|कॅश|रोख|एक साथ|एकरकमी/;
const PRICE = /\b(?:price|cost)\b|कीमत|दाम|किंमत/;
const INSURANCE = /\b(?:insurance|insured|policy|premium|bima|vima)\b|इंश्योरेंस|इन्शुरन्स|बीमा|बीमे|विमा|विम्य|पॉलिसी|प्रीमियम/;
const COMPULSORY = /\b(?:compulsory|mandatory|optional|required)\b|अनिवार्य|बंधनकारक|सक्ती|ऐच्छिक/;
const REFUSE = /\b(?:need|necessary|must|have to|without|remove|refuse|say no|cancel|skip)\b|(?:don't|do not) (?:want|need)|जरूरी|मना|हटा|बिना|नहीं चाहिए|लेना (?:ही )?(?:पड़|पड)|गरज|आवश्यक|काढ|शिवाय|नको|घ्यावा|नाकार/;

/** Which of a situation's three questions a line asks. A wrong "yes" would hide a cost, so each needs clear words. */
export function situationAsksIn(id: SituationId, line: string): SituationAsk[] {
  const text = plain(line);
  const base = asksIn(line);
  const isTotal = base.includes("total") || ALTOGETHER.test(text) && (HOW_MUCH.test(text) || PRICE.test(text));
  const isReturned = BACK.test(text) && (GOLD.test(text) || WHEN.test(text)) && !isTotal;
  const isChoice = COMPULSORY.test(text) || INSURANCE.test(text) && REFUSE.test(text);
  const isAsked: Readonly<Record<SituationAsk, boolean>> = {
    fee: base.includes("fee"),
    received: base.includes("received") && !isTotal,
    total: isTotal,
    missed: MISSED.test(text),
    returned: isReturned,
    price: CASH.test(text) || PRICE.test(text) && !isTotal && !base.includes("fee"),
    premium: base.includes("fee") && !base.includes("received") || INSURANCE.test(text) && (HOW_MUCH.test(text) || PRICE.test(text)) && !base.includes("received") && !isChoice,
    choice: isChoice,
  };
  return situations[id].asks.filter((ask) => isAsked[ask]);
}

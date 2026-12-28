// Works out what a savings policy takes and gives, from the figures in its own schedule. No model is involved.
// It answers only when the paper gives every figure, once. Otherwise it says nothing, because a guess about money is worse.
import { readAmounts } from "@yaani/core";
import { dayIn } from "./day";
import { money } from "./own-offer";
import type { SummaryLang } from "./summary-view";

interface Payments {
  /** In paise, so that no sum is ever rounded. */
  readonly each: number;
  readonly total: number;
  /** The rows of the paper that say so. */
  readonly quotes: readonly string[];
}
export interface PolicySums {
  readonly pays: Payments & { readonly years: number };
  /** `years` is null when the money comes once, at the end. */
  readonly gets: Payments & { readonly years: number | null };
}

export const RUPEES = String.raw`(?:₹|Rs\.?|INR)[ \t]*(\d[\d,]*(?:\.\d{1,2})?)(?![\d%])`;
export const YEARS = String.raw`(?:last[ \t]+)?(\d{1,2})[ \t]*years?\b`;
const YEARLY = String.raw`(annual(?:ly)?|yearly)\b`;

interface Row {
  readonly value: string;
  readonly quote: string;
}
/** One row of the schedule, on one line or as a table. Null if it is missing, or if two rows disagree. */
export function row(text: string, label: string, value: string): Row | null {
  const found = [...text.matchAll(new RegExp(String.raw`^[ \t|*•]*${label}[ \t|:*]*(?:\r?\n[ \t|:*]*)?${value}[^\r\n|]*`, "gimu"))];
  if (new Set(found.map((match) => match[1]!.replaceAll(",", "").toLowerCase())).size !== 1) return null;
  return { value: found[0]![1]!.replaceAll(",", ""), quote: found[0]![0].replace(/[|*•]+/g, " ").replace(/\s+/g, " ").trim() };
}
const yearlyBenefit = (paper: string) => row(paper, "Annual Survival Benefit", RUPEES);
export const payoutPeriod = (paper: string) => row(paper, "Payout Period", YEARS);
const premiumTerm = (paper: string) => row(paper, "Premium Pay(?:ing|ment) Term", YEARS);
/** For how many years this customer pays. */
export function premiumYears(paper: string): number | null {
  const term = premiumTerm(paper);
  return term && Number(term.value);
}
const paise = (rupees: string) => Math.round(Number(rupees) * 100);
function everyYear(amount: Row, period: Row): Payments & { years: number } {
  const [each, years] = [paise(amount.value), Number(period.value)];
  return { each, years, total: each * years, quotes: [amount.quote, period.quote] };
}

const ON_MATURITY = /sum assured on maturity[\s|:*]*(?:₹|rs\.?|inr)?\s*\d/i;
/**
 * "Sum Assured on Maturity" sounds like money that comes in one go at the end. Where a policy pays a yearly survival benefit, it is
 * paid out through those yearly payments instead. The row alone misleads, so the rows that say how the money comes take its place.
 */
export function howItIsPaid(paper: string, quotes: readonly string[]): readonly string[] {
  if (!quotes.some((quote) => ON_MATURITY.test(quote))) return quotes;
  const benefit = yearlyBenefit(paper);
  if (!benefit) return quotes;
  const paid = [benefit, payoutPeriod(paper)].flatMap((found) => found?.quote ?? []);
  return [...new Set([...paid, ...quotes.filter((quote) => !ON_MATURITY.test(quote))])];
}

function givesBack(paper: string): PolicySums["gets"] | null {
  if (/survival benefit/i.test(paper)) {
    const [benefit, period] = [yearlyBenefit(paper), payoutPeriod(paper)];
    return benefit && period && everyYear(benefit, period);
  }
  const once = row(paper, "(?:Guaranteed )?(?:Sum Assured on Maturity|Maturity (?:Amount|Benefit))", RUPEES);
  return once && { each: paise(once.value), years: null, total: paise(once.value), quotes: [once.quote] };
}

export function policySums(paper: string): PolicySums | null {
  const premium = row(paper, "Annuali[sz]ed Premium", RUPEES);
  const often = row(paper, "Premium Pay(?:ing|ment) Frequency", YEARLY);
  const term = premiumTerm(paper);
  const gets = givesBack(paper);
  if (!premium || !often || !term || !gets) return null;
  // An extra charge for this customer would be in the total, and then the yearly premium alone is not what they pay.
  const charged = row(paper, "Total Premium per Frequency", RUPEES);
  if (charged && paise(charged.value) !== paise(premium.value)) return null;
  const pays = everyYear(premium, term);
  return [pays.total, gets.total].every((total) => total > 0 && Number.isSafeInteger(total)) ? { pays, gets } : null;
}

export interface Cover {
  /** In paise. */
  readonly amount: number;
  readonly quote: string;
}
/** What the schedule pays if the insured person dies. */
export function coverOnDeath(paper: string): Cover | null {
  const cover = row(paper, "(?:Sum Assured on Death|Death Sum Assured)", RUPEES);
  return cover && { amount: paise(cover.value), quote: cover.quote };
}

/** What each part is called, on the page and aloud. */
export const SUM_TITLES: Readonly<Record<SummaryLang, { readonly pays: string; readonly gets: string; readonly each: string; readonly both: string; readonly cover: string }>> = {
  en: { pays: "What you pay", gets: "What you get back", each: "What you pay and get back", both: "The full sum", cover: "For the family" },
  hi: { pays: "कितना भरना है", gets: "कितना मिलेगा", each: "कितना भरना है, कितना मिलेगा", both: "पूरा हिसाब", cover: "परिवार के लिए" },
  mr: { pays: "किती भरायचं", gets: "किती मिळेल", each: "किती भरायचं, किती मिळेल", both: "पूर्ण हिशोब", cover: "कुटुंबासाठी" },
};

const rupees = (paise: number) => money(paise / 100);

/** What the person pays. Our own words, around figures that code worked out. */
export function sayPays({ pays: { each, years, total } }: PolicySums, lang: SummaryLang): string {
  if (lang === "hi") return `आपको हर साल ${rupees(each)} भरने हैं, ${years} साल तक। कुल मिलाकर ${rupees(total)}।`;
  if (lang === "mr") return `तुम्हाला दरवर्षी ${rupees(each)} भरायचे आहेत, ${years} वर्षं. एकूण ${rupees(total)}.`;
  return `You pay ${rupees(each)} a year for ${years} years. That is ${rupees(total)} in all.`;
}

/** What the person gets back, and that it comes year by year if it does. */
export function sayGets({ gets: { each, years, total } }: PolicySums, lang: SummaryLang): string {
  if (lang === "hi") {
    const how = years === null ? `पॉलिसी पूरी होने पर आपको ${rupees(total)} मिलेंगे।` : `आपको हर साल ${rupees(each)} मिलेंगे, ${years} साल तक। ये एक साथ नहीं मिलेंगे। कुल मिलाकर ${rupees(total)}।`;
    return `${how} बोनस इसमें नहीं जोड़ा है।`;
  }
  if (lang === "mr") {
    const how = years === null ? `पॉलिसी पूर्ण झाल्यावर तुम्हाला ${rupees(total)} मिळतील.` : `तुम्हाला दरवर्षी ${rupees(each)} मिळतील, ${years} वर्षं. ते एकदम मिळणार नाहीत. एकूण ${rupees(total)}.`;
    return `${how} बोनस यात धरलेला नाही.`;
  }
  const how = years === null ? `You get ${rupees(total)} when the policy ends.` : `You get ${rupees(each)} a year for ${years} years, not all at once. That is ${rupees(total)} in all.`;
  return `${how} Bonuses are not counted.`;
}

/** Said before the sums, for somebody who has missed a payment and hasn't told us. */
export const IF_ALL_PAID: Readonly<Record<SummaryLang, string>> = {
  en: "If every payment is made:", hi: "अगर सारे पैसे समय पर भरे जाएँ, तो:", mr: "सगळे हप्ते वेळेवर भरले तर:",
};

/** What the family gets, and when. The bare row, "Sum Assured on Death", tells most people nothing. */
export function sayCover({ amount }: Cover, lang: SummaryLang): string {
  if (lang === "hi") return `बीमा वाले व्यक्ति की मृत्यु होने पर परिवार को ${rupees(amount)} मिलेंगे। ये तभी, जब तब तक के सारे प्रीमियम भरे गए हों। बोनस इसमें नहीं जोड़ा है।`;
  if (lang === "mr") return `विमा असलेल्या व्यक्तीचा मृत्यू झाल्यास कुटुंबाला ${rupees(amount)} मिळतील. हे तेव्हाच, जेव्हा तोपर्यंतचे सगळे हप्ते भरलेले असतील. बोनस यात धरलेला नाही.`;
  return `If the insured person dies, the family gets ${rupees(amount)}. This is only if all the premiums due by then were paid. Bonuses are not counted.`;
}

/** Both sides together, and the gap between them. */
export function saySums({ pays, gets }: PolicySums, lang: SummaryLang): string {
  const gap = gets.total - pays.total;
  const [paid, got, apart] = [rupees(pays.total), rupees(gets.total), rupees(Math.abs(gap))];
  if (lang === "hi") {
    const end = gap === 0 ? "यानी जितना दिया, उतना ही।" : `यानी जितना दिया, उससे ${apart} ${gap < 0 ? "कम" : "ज़्यादा"}।`;
    return `कुल मिलाकर आप ${paid} भरेंगे। बोनस छोड़कर ${got} वापस मिलेंगे। ${end} ये तभी, जब सारे प्रीमियम भरे जाएँ और बीमा वाला व्यक्ति जीवित रहे। टैक्स इसमें नहीं जोड़ा है।`;
  }
  if (lang === "mr") {
    const end = gap === 0 ? "म्हणजे जितके दिले, तितकेच." : `म्हणजे जितके दिले, त्यापेक्षा ${apart} ${gap < 0 ? "कमी" : "जास्त"}.`;
    return `एकूण तुम्ही ${paid} भराल. बोनस सोडून ${got} परत मिळतील. ${end} हे तेव्हाच, जेव्हा सगळे हप्ते भरले जातील आणि विमा असलेली व्यक्ती हयात असेल. कर यात धरलेला नाही.`;
  }
  const end = gap === 0 ? "That is exactly what you paid." : `That is ${apart} ${gap < 0 ? "less" : "more"} than you paid.`;
  return `In all, you pay ${paid}. Without bonuses, ${got} comes back. ${end} This is only if every premium is paid and the insured person is living. Tax is not counted.`;
}

const DOUBT = /[?？]|\b(?:not|no|never|maybe|perhaps|about|think|guess|nahi|nahin|shayad)\b|n't\b|नहीं|नही|नाही|शायद|कदाचित|लगभग|साधारण|पता|माहीत|माहित/iu;

/** Whether somebody said the whole amount themselves. Anything unclear is asked again, and "I understood" never passes. */
export function saysTotal(answer: string, lang: SummaryLang, yearly: number, total: number): boolean {
  if (DOUBT.test(answer)) return false;
  const amounts = readAmounts(answer, lang);
  if (amounts.some(({ unreadable }) => unreadable)) return false;
  const said = amounts.filter(({ unit }) => unit === "INR" || unit === "none").map(({ value }) => value);
  // "6 lakh by 2031" is the right total with a year beside it.
  const year = Number(dayIn(answer, lang)?.slice(0, 4));
  return said.includes(total) && said.every((value) => value === total || value === yearly || value === year);
}

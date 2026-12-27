// What somebody was told about a policy's money, checked by code against the figures in its own schedule.
// "You only pay for 8 years" can look right to a model, because the paper has lines about 8 years, for other customers.
import { readAmounts } from "@yaani/core";
import { money } from "./own-offer";
import { premiumYears, sayGets, sayPays, SUM_TITLES, type PolicySums } from "./policy-sums";
import { line } from "./summary";
import type { SummaryLang, SummaryLine } from "./summary-view";

const HELPERS = String.raw`(?:(?:will|would|has|have|had|needs?|must|should|shall|can|is|are|be|to|only|just|also|then|later|still|required|supposed)\s+)*`;
const PAYS = String.raw`(?:pays?|deposits?|invests?|gives?|provides?)\b`;
const GETS = String.raw`(?:gets?|receives?)\b`;
const COMPANY = String.raw`\b(?:company|insurer|insurance|policy|plan|product|scheme)\s+`;
/** The customer pays, or the premium is so much. */
const GIVES = new RegExp(String.raw`\b(?:customer|policyholder)\b.{0,24}\b${PAYS}|^${HELPERS}${PAYS}|^(?:the )?(?:(?:yearly|annual) )?premiums?\b`, "i");
/** The customer gets, or the company pays. */
const TAKES = new RegExp(String.raw`\b(?:customer|policyholder|family)\b.{0,24}\b(?:${GETS}|is paid\b)|^${HELPERS}${GETS}|${COMPANY}${HELPERS}(?:${PAYS}|returns?\b)`, "i");
/** A promise about any of these is not about the yearly premium or what the schedule pays back, so it is compared line by line. */
const ASIDE = /\b(?:die[sd]?|death|dead|cover(?:age)?|insurance (?:of|for|worth|amount|money|benefit)|insured|assured|nominee|bonus(?:es)?|tax(?:es)?|gst|loans?|leaves?|leaving|stops?|stopping|surrender\w*|withdraw\w*|cancel\w*|exits?|month(?:s|ly)?|quarter\w*|half|weeks?|weekly|days?|daily|late|grace|medical|fees?|charges?|commission|discount|interest|per ?cent)\b|%/i;
const YEARS = /\b(?:for|till|until|up to|over)\s+(?:(?:only|just|about|the first)\s+)?(\d{1,2})[ -]years?\b/gi;
/** People say "48,000" for ₹48,250.50. */
const ROUNDED = 0.01;

const isNear = (told: number, paise: number) => Math.abs(told - paise / 100) <= (paise / 100) * ROUNDED;
const isIn = (paper: string, rupees: number) => (paper.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).some((number) => Number(number.replaceAll(",", "")) === rupees);

const count = (years: number, one: string, many: string) => `${years} ${years === 1 ? one : many}`;
const MORE: Readonly<Record<SummaryLang, (told: number, years: number, amount: string) => string>> = {
  en: (told, years, amount) => `You were told ${count(told, "year", "years")}, so that is ${count(years, "more year", "more years")} and ${amount} more.`,
  hi: (told, years, amount) => `आपसे ${told} साल कहा गया था। यानी ${years} साल और ${amount} ज़्यादा।`,
  mr: (told, years, amount) => `तुम्हाला ${count(told, "वर्ष", "वर्षं")} असं सांगितलं होतं. म्हणजे ${count(years, "वर्ष", "वर्षं")} आणि ${amount} जास्त.`,
};

type Side = "pays" | "gets";
/** The words about what goes in and what comes out. "You get 52,000 and pay 50,000 for 8 years" has both. Null if the two cannot be told apart. */
function sidesOf(claim: string): Readonly<Record<Side, string>> | null {
  const pieces = claim.split(/(?:[,;]\s+|\s+)(?:and|but)\s+|[,;]\s+/i).map((words) => ({ words, isPaid: GIVES.test(words), isGot: TAKES.test(words) }));
  if (pieces.some(({ isPaid, isGot }) => isPaid && isGot)) return null;
  // "for 8 years" on its own belongs to what came before it.
  const about = pieces.map((_, i) => pieces.slice(0, i + 1).findLast(({ isPaid, isGot }) => isPaid || isGot));
  const wordsFor = (isMine: (piece: (typeof pieces)[number]) => boolean) => pieces.filter((_, i) => about[i] && isMine(about[i])).map(({ words }) => words).join(", ");
  return { pays: wordsFor(({ isPaid }) => isPaid), gets: wordsFor(({ isGot }) => isGot) };
}

/** Words that can turn a promise round, and words for a time shorter than a year. */
const NOT = /(?<![\p{L}\p{M}])(?:no|not|none|never|nothing|cannot|without|(?:do|does|did|wo|would|ca|could|is|are|was|should|must|need|has|have)n['’]?t|नहीं|नही|नाहीत?|नको|नका|मत|ना?|बिना|विना|na+h?i+n?|nako|mat|bina)(?![\p{L}\p{M}])/iu;
const SHORTER = /month|quarter|week|half|daily|\bdays?\b|महीन|महिन|माह|माही|हफ|आठवड|दिन|दिवस|रोज|mahin|haft|\broz\b/iu;

/**
 * Whether a claim about money in or out is plainly theirs: it has only numbers that they said, and no word that could change what those mean.
 * In our samples Prism gave rough but true words, such as "50000 something money everyear till 8 year", 0.2 or less for saying the same
 * as the claim, so code settles these. Prism still decides all the others.
 */
export function isTheirMoney(said: string, claim: string): boolean {
  if (NOT.test(said) || NOT.test(claim) || SHORTER.test(said) !== SHORTER.test(claim)) return false;
  const sides = sidesOf(claim);
  if (!sides || Boolean(sides.pays) === Boolean(sides.gets)) return false;
  const theirs = (["en", "hi", "mr"] as const).flatMap((lang) => readAmounts(said, lang)).filter(({ unreadable }) => !unreadable).map(({ value }) => value);
  const numbers = readAmounts(claim, "en");
  return numbers.length > 0 && numbers.every(({ value, unreadable }) => !unreadable && theirs.includes(value));
}

/** Whether the schedule says otherwise, and how many more years it takes than they were told. */
function checked(words: string, paper: string, { each, total, years }: PolicySums[Side]): { readonly isWrong: boolean; readonly told: number; readonly extra: number } {
  const told = [...words.matchAll(YEARS)].map((match) => Number(match[1]));
  const rupees = readAmounts(words, "en").filter(({ unit, unreadable }) => unit === "INR" && !unreadable).map(({ value }) => value);
  const isAmountWrong = rupees.length === 1 && !isNear(rupees[0]!, each) && !isNear(rupees[0]!, total) && !isIn(paper, rupees[0]!);
  const isTimeWrong = years !== null && told.length > 0 && !told.includes(years);
  return { isWrong: isAmountWrong || isTimeWrong, told: told[0] ?? 0, extra: isTimeWrong && !isAmountWrong && told.length === 1 ? Math.max(0, years - told[0]!) : 0 };
}

interface Broken {
  readonly line: SummaryLine;
  readonly quotes: readonly string[];
  /** Which of the claims this answers. */
  readonly claims: readonly string[];
}
/** What the schedule says instead of claims made in one breath, in our own words. Null if it keeps them, or if they are about something else. */
export function brokenPromise(all: readonly string[], paper: string, sums: PolicySums, lang: SummaryLang): Broken | null {
  const about = all.flatMap((claim) => {
    const sides = ASIDE.test(claim) ? null : sidesOf(claim);
    return sides && (sides.pays || sides.gets) ? [{ claim, sides }] : [];
  });
  const claims = about.map(({ claim }) => claim);
  const wordsFor = (side: Side) => about.map(({ sides }) => sides[side]).filter(Boolean).join(", ");
  const sides = { pays: wordsFor("pays"), gets: wordsFor("gets") };
  const pays = checked(sides.pays, paper, sums.pays);
  if (!pays.isWrong && !checked(sides.gets, paper, sums.gets).isWrong) return null;
  const more = pays.extra > 0 ? ` ${MORE[lang](pays.told, pays.extra, money((pays.extra * sums.pays.each) / 100))}` : "";
  const paid = `${sayPays(sums, lang)}${more}`;
  const titles = SUM_TITLES[lang];
  if (!sides.gets) return { claims, line: line(lang, titles.pays, paid), quotes: sums.pays.quotes };
  if (!sides.pays) return { claims, line: line(lang, titles.gets, sayGets(sums, lang)), quotes: sums.gets.quotes };
  return { claims, line: line(lang, titles.each, `${paid} ${sayGets(sums, lang)}`), quotes: [...sums.pays.quotes, ...sums.gets.quotes] };
}

/** One item of a list that holds only for some customers: "The first two years' premiums, if the premium paying term is 8 years; or". */
const FOR_SOME = new RegExp(
  String.raw`(^|[\n•;:]|(?<!\bRs)[.!?]\s)(?:(?![.!?]\s)[^\n•;:])*?\b(?:if|where|when|for)\s+(?:(?:the|your)\s+)?premium\s+pay(?:ing|ment)\s+term\s+(?:is|of)\s+`
  + String.raw`((?:\d{1,2}(?:\s*years?)?(?:\s*(?:,|or|and|/)\s*)?)+)(?:[;,]?\s*or\b)?(?=\s*(?:[.;\n•]|$|\d{1,2}[.)]))`, "gi");

/**
 * The paper without the lines for customers with another premium paying term, so that no model can answer this one from them.
 * What was left out is marked, in case somebody is shown a line that ran across it.
 */
export function forThisCustomer(paper: string): string {
  const own = premiumYears(paper);
  if (own === null) return paper;
  return paper.replace(FOR_SOME, (item: string, before: string, terms: string) => ((terms.match(/\d+/g) ?? []).map(Number).includes(own) ? item : `${before}[…]`));
}

// Somebody who has stopped paying for a policy. The usual sums only hold if every payment is made, so for them those sums are wrong.
// Code counts the payments that they say they made and holds them against the paper's own rule. If the count isn't clear, it asks.
import type { Day } from "./day";
import { money } from "./own-offer";
import { leastYears, NUMBERS, numberOf } from "./policy-plan";
import { policySums, type PolicySums } from "./policy-sums";
import { stoppedText } from "./policy-stopped-text";
import { yearsIn } from "./spoken-time";
import { line } from "./summary";
import { plainDigits } from "./summary-digits";
import type { Asked, SummaryLang } from "./summary-view";

const plain = (words: string) => plainDigits(words.normalize("NFC"));
const NOT_LETTER = String.raw`(?![\p{L}\p{M}])`;
const PAID = new RegExp(String.raw`\b(?:paid|gave|deposited|submitted|did (?:pay|submit|deposit)|made)\b|\b(?:bhar[aei]|diy[ae]|jama (?:kiy[ae]|kar\w*))\b|भर(?:ा|े|ी|ला|ले|ली|लं)${NOT_LETTER}|दि(?:या|ए|ये|ले|ला)${NOT_LETTER}|जमा कि`, "iu");
const STOPS = [
  String.raw`\b(?:stopped|quit|discontinued)\b(?:\W+\w+){0,3}?\W+(?:pay\w*|premiums?|submitting|depositing)\b`,
  String.raw`\b(?:pay\w*|premiums?|paid)\b[^.?!।]{0,40}\b(?:stopped|quit|discontinued)\b`,
  String.raw`\b(?:we|I|they|he|she|have|had) (?:stopped|discontinued)\b(?: it| (?:the|this|my|our) (?:policy|plan))?\s*(?:$|,|after\b|in\b|from\b|since\b)`,
  String.raw`\bpolicy (?:has |had |is |was |got )?(?:already )?lapsed\b|\blapse ho (?:ga|chuk)|(?:लैप्स|लॅप्स) (?:हो (?:ग|चु)|झाल)`,
  String.raw`\bpaid\b[^?!।]{0,60}\b(?:not after|then nothing|nothing after|unable to pay)\b`,
  String.raw`\b(?:didn['’]?t|did not|haven['’]?t|have not|hasn['’]?t|has not|couldn['’]?t|could not|never)\b(?:\W+\w+){0,2}?\W+(?:pay|paid|submit\w*|deposit\w*)\b`,
  String.raw`\bmissed\b(?:\W+\w+){0,3}?\W+(?:premiums?|payments?|years?)\b`,
  String.raw`\b(?:paid only|only (?:paid|gave|deposited|submitted|made))\b`,
  String.raw`\b(?:nahi+n?|nhi)\s+(?:bhar[aei]|bhar pa\w+|diy[ae]|de pa\w+|jama)\b|\bjama (?:nahi+n?|nhi)\b`,
  String.raw`\b(?:bharna|dena)\s+(?:band|chhod|chod)\b(?!\s+(?:kar\s*)?(?:sak|du\b|doon|dun|lu\b|loon|den\b))`,
  String.raw`\bbhar[aei]\b[^.?!।]{0,40}\b(?:band|chhod|chod)\w*`,
  String.raw`\b(?:sirf|only)\b[^.?!।]{0,30}\bbhar[aei]\b`,
  String.raw`(?:नहीं|नही)\s+(?:भर(?:ा|े|ी)|भर पा|दि(?:या|ए|ये)|दे पा|जमा)|जमा\s+(?:नहीं|नही)`,
  String.raw`(?:भरना|देना|भरणं|भरणे|भरायचं)\s+(?:बंद|छोड़|थांब)(?!\s*(?:कर\s*)?(?:सक|दूँ|दूं|दें|लूँ|लूं)|\s+(?:करू|केल(?:ा|े|ी|ं)\s+तर))`,
  String.raw`भर(?:ा|े|ी|ला|ले|ली|लं)${NOT_LETTER}[^.?!।]{0,40}(?:बंद|छोड़|थांब)`,
  String.raw`(?:सिर्फ़|सिर्फ|केवल|फक्त)[^.?!।]{0,30}भर(?:ा|े|ी|ला|ले|ली|लं)${NOT_LETTER}`,
  String.raw`भर(?:ला|ले|ली|लं)\s+(?:नाही|नाहीत)|भरता\s+(?:आल\S*)\s+नाही`,
].map((words) => new RegExp(words.normalize("NFC"), "iu"));
const IF = /\b(?:if|suppose|agar)\b|अगर|यदि|जर(?![\p{L}\p{M}])/iu;
/** A company that hasn't paid is another matter. */
const THEY = /\b(?:company|insurer|agent|bank)\b|कंपनी|एजेंट|बैंक|बँक/iu;
const sentences = (words: string) => words.split(/[.?!।;\n]+/u);
const clauses = (words: string) => words.split(/[.?!।;,\n]+|\b(?:after (?:that|this)|(?:us|is) ?ke baad)\b|(?:उसके|इसके) बाद|त्यानंतर|\b(?:but|and|then|so|phir|fir|lekin|par|aur|toh?)\b|(?<![\p{L}\p{M}])(?:फिर|लेकिन|पर|और|मगर|नंतर|मग|पण|आणि)(?![\p{L}\p{M}])/iu);

/** Whether they say that payments have stopped. "If I stop" has not happened. */
export function hasStopped(words: string): boolean {
  return sentences(plain(words)).some((sentence) => STOPS.some((stop) => {
    const found = stop.exec(sentence);
    if (!found) return false;
    const before = sentence.slice(0, found.index).split(",").at(-1)!;
    return !/\byet\b/i.test(sentence) && !IF.test(before) && !THEY.test(`${before}${found[0]}`);
  }));
}

const CALENDAR_YEAR = /(?<!\d)(?:19|20)\d\d(?!\d)/g;
const NOT_A_COUNT = /\b(?:ago|back|late|pehle|not|never|nahi+n?|nhi|missed|fewer|less|more|after|baad)\b|बाद|कम(?:ी)?\s|ज़्यादा|जास्त|n['’]t\b|पहले|पूर्वी|नहीं|नही|नाही/iu;
const TIMES = String.raw`(?:times?|payments?|premiums?|instal?lments?|baar|bar|kist\w*|बार|किस्त|किश्त|वेळा|हप्त)`;
const SPOKEN: Readonly<Record<string, number>> = {
  ek: 1, एक: 1, do: 2, दो: 2, दोन: 2, teen: 3, तीन: 3, char: 4, chaar: 4, चार: 4, paanch: 5, panch: 5, पाँच: 5, पांच: 5, पाच: 5,
  ...Object.fromEntries(NUMBERS.map((word, i) => [word, i + 1])),
};
const COUNTED = new RegExp(String.raw`(?<![\p{L}\p{M}\d])(\d{1,2}|${Object.keys(SPOKEN).join("|")})\s+(?:yearly\s+|annual\s+)?${TIMES}`, "giu");
const counted = (word: string) => Number.parseInt(word, 10) || SPOKEN[word.toLowerCase()]!;
function countIn(words: string, lang: SummaryLang): readonly number[] {
  const own = words.replace(CALENDAR_YEAR, " ").replace(/\btwice\b/gi, "2 times").replace(/\bonce\b/gi, "1 time");
  const years = yearsIn(own, lang) ?? yearsIn(own, "en");
  return [...(years === null ? [] : [years]), ...[...own.matchAll(COUNTED)].map((match) => counted(match[1]!))];
}
const only = <T>(found: readonly T[]): T | null => (new Set(found).size === 1 ? found[0]! : null);
/** How many yearly payments they say they made. Years that were missed, or that have passed since, don't count. Null if it isn't clear. */
export const paidYears = (words: string, lang: SummaryLang): number | null =>
  only(clauses(plain(words)).filter((clause) => PAID.test(clause) && !NOT_A_COUNT.test(clause)).flatMap((clause) => countIn(clause, lang)));

/** "2", "only 2 times" or "two years", said to somebody who has just asked how many. */
function bareCount(words: string, lang: SummaryLang): number | null {
  const own = plain(words).trim().replace(/[.!।]+$/u, "");
  if (own.split(/\s+/).length > 5 || /\?/.test(own) || NOT_A_COUNT.test(own)) return null;
  const bare = /^\d{1,2}$/.exec(own);
  return bare ? Number(own) : only(countIn(own, lang));
}

/** The year from which they didn't pay: "from 2021 we didn't pay", "stopped in 2021". */
const stoppedIn = (words: string): number | null =>
  only(clauses(plain(words)).filter((clause) => hasStopped(clause) || /\bstopped\b/i.test(clause)).flatMap((clause) => (clause.match(CALENDAR_YEAR) ?? []).map(Number)));

const RESTART = /\b(?:restart|resum|reviv|reopen|reactivat)\w*|\bstart\w*\s+(?:\w+\s+){0,3}again\b|\b(?:dobara|phir se|fir se)\s+(?:\w+\s+){0,2}(?:chalu|shuru|start)\b|(?:दोबारा|दुबारा|फिर से|पुन्हा|परत)\s+(?:चालू|शुरू|सुरू)/iu;
const PENALTY = /\bpenalt|\bjurmana\b|\bfine\b|जुर्मान|पेनल्टी|दंड/iu;
const ABOUT_MONEY = new RegExp([
  String.raw`\b(?:get|gets|receive|refund|profit\w*|benefit\w*|worth|loss|lose|lost|(?:money|anything|something|come) back|how much back|left|of any use|die[sd]?|death|family|what (?:happens|now)|surrender)\b`,
  String.raw`\b(?:mil\w*|wapas|vapas|fa+y?da\w*|nuksa+n|faltu|bekar|kya hoga|doob\w*|bacha)\b`,
  "मिल|मिळ|वापस|परत|फ़ायद|फायद|नुकसान|तोटा|क्या होगा|काय होईल|डूब|बुड|बच|मौत|मृत्य|परिवार|कुटुंब|सरेंडर",
].join("|").normalize("NFC"), "iu");

/** The paper's own sentences. A scan can break one across two lines. */
const linesOf = (paper: string) => paper.replace(/([^\s.:;])[ \t]*\n[ \t]*(?=[a-z])/g, "$1 ").split(/\n|(?<=(?<!\bRs)[.;])\s+/).map((next) => next.replace(/[|*•]+/g, " ").replace(/\s+/g, " ").trim());
const LAPSES = /\bno (?:benefits?|money)\b[^.]*\blapse|\blapse[sd]?\b[^.]*\bno (?:benefits?|money)\b/i;
const COVER_ENDS = /\bcover (?:will|shall) cease\b|\bcover ceases\b/i;
const SMALLER = /\bpaid[- ]?up\b[^.]*\bmultiplied by the ratio of (?:the )?premiums? paid to (?:the )?premiums? payable\b/i;
const NO_BONUS = /\bcease to qualify\b[^.]*\bbonus|\bnot (?:accrue|earn)\b[^.]*\bbonus/i;
const REVIVED = new RegExp(String.raw`\breviv\w*\b[^.]*\bwithin (\d{1,2}|${NUMBERS.join("|")}) (?:consecutive )?years?\b[^.]*\bfirst unpaid premium`, "i");
const REVIVAL_COST = /\breviv\w*\b[^.]*\boutstanding premiums?\b[^.]*\binterest\b/i;
const FEE = /\brevival (?:charges?|fees?) of (?:₹|Rs\.?|Rupees)\s*(\d[\d,]*)/i;
const MAX_LINES = 3;

const rupees = (paise: number) => money(paise / 100);
type Reply = Pick<Asked, "quotes" | "outcome" | "choices"> & { readonly title: string; readonly text: string };

function restart(paper: string, words: readonly string[], sums: PolicySums, lang: SummaryLang, today: Day): Reply | null {
  const t = stoppedText[lang];
  const lines = linesOf(paper);
  const [when, cost] = [lines.find((next) => REVIVED.test(next)), lines.find((next) => REVIVAL_COST.test(next))];
  if (!when || !cost) return null;
  const years = numberOf(REVIVED.exec(when)![1]!, NUMBERS);
  const stopped = only(words.flatMap((next) => stoppedIn(next) ?? []));
  const [last, now] = [stopped === null ? null : stopped + years, Number(today.slice(0, 4))];
  const time = last === null || last > now ? [] : [last < now ? t.over(last) : t.until(last)];
  const fee = FEE.exec(cost)?.[1];
  return { title: t.restartTitle, outcome: "answered", quotes: [when, cost], text: [t.restart(years), ...time, t.cost(rupees(sums.pays.each), fee ? money(Number(fee.replaceAll(",", ""))) : null), t.beforePaying].join(" ") };
}

/** What is left. `paid` is a number of payments, or only which side of the paper's rule they are on. */
function whatIsLeft(paper: string, paid: number | "fewer" | "enough" | null, { pays, gets }: PolicySums, lang: SummaryLang): Reply | null {
  const t = stoppedText[lang];
  const { title } = t;
  const rule = leastYears(paper);
  const lines = linesOf(paper);
  if (!rule) return { title, text: t.noRule, outcome: "not_found", quotes: [] };
  if (paid === null) return { title, text: t.howMany, outcome: "clarify", quotes: [], choices: t.choices(rule.least) };
  if (typeof paid === "number" && paid >= pays.years) return null;
  const said = typeof paid === "number" ? [t.paid(paid, rupees(paid * pays.each))] : [];
  const reply = (text: readonly string[], quotes: readonly (string | undefined)[]): Reply =>
    ({ title, text: text.join(" "), outcome: "answered", quotes: [...new Set([rule.quote, ...quotes.flatMap((quote) => quote ?? [])])].slice(0, MAX_LINES) });
  if (paid === "fewer" || (typeof paid === "number" && paid < rule.least)) {
    const [lapsed, cover] = [lines.find((next) => LAPSES.test(next)), lines.find((next) => COVER_ENDS.test(next))];
    return reply([...(said.length ? said : [t.paidFewer(rule.least)]), t.nothing(rule.least), ...(cover ? [t.coverStopped] : []), t.count, t.askCompany], [lapsed, cover]);
  }
  if (paid === "enough") return reply([t.enough(rule.least), t.exact], []);
  const [ratio, bonus] = [lines.find((next) => SMALLER.test(next)), lines.find((next) => NO_BONUS.test(next))];
  const [each, total] = [gets.each, gets.total].map((full) => rupees(Math.round((full * paid) / pays.years))) as [string, string];
  const smaller = !ratio ? t.someValue : gets.years === null ? t.smallerOnce(total, rupees(gets.total)) : t.smallerYearly(each, gets.years, total, rupees(gets.each));
  return reply([...said, t.enough(rule.least), smaller, ...(bonus ? [t.noBonus] : []), t.askCompany], [ratio, bonus]);
}

const same = (words: string) => words.normalize("NFC").trim().replace(/[.?!।]+$/u, "").toLowerCase();

/**
 * An answer for somebody who has stopped paying, now or in what they said before. "paper" if they ask something that needs the paper to be
 * read: the usual sums must not answer it either. Null if payments haven't stopped, or if this isn't a policy that code can work out.
 */
export function fromStopped(paper: string, question: string, before: readonly string[], lang: SummaryLang, today: Day): Asked | "paper" | null {
  const sums = policySums(paper);
  if (!sums) return null;
  const answer = (reply: Reply | null): Asked | "paper" => {
    if (!reply) return "paper";
    const { title, text, ...rest } = reply;
    return { question, line: line(lang, title, text), ...rest };
  };
  const all = [question, ...before];
  if (RESTART.test(question)) return answer(restart(paper, all, sums, lang, today));
  const least = leastYears(paper)?.least;
  const tapped = (words: string) => (least ? (["fewer", "enough"] as const)[stoppedText[lang].choices(least).findIndex((choice) => same(choice) === same(words))] ?? null : null);
  const choice = tapped(question);
  if (choice) return answer(whatIsLeft(paper, choice, sums, lang));
  const [isNow, wasBefore] = [hasStopped(question), before.some(hasStopped)];
  if (!isNow && !wasBefore) return null;
  if (PENALTY.test(question)) return answer(restart(paper, all, sums, lang, today));
  const reply = wasBefore && !isNow ? bareCount(question, lang) : null;
  if (reply !== null) return answer(whatIsLeft(paper, reply, sums, lang));
  if (!ABOUT_MONEY.test(plain(question))) return isNow ? "paper" : null;
  // What they say now counts before what they said earlier, and the last thing they said before the first.
  const paid = [paidYears(question, lang), ...before.toReversed().map((words) => tapped(words) ?? paidYears(words, lang) ?? bareCount(words, lang))].find((count) => count !== null) ?? null;
  return answer(whatIsLeft(paper, paid, sums, lang));
}

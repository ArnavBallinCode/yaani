// Mistakes that a model makes when it puts a line in plain words, and that Prism scored as right. Every number in them is in the line, so
// checking numbers does not find them either. Code looks for them by name.

/** For the models: how to read these lines. */
export const READ_RIGHT = `A "grace period" is the time after the due date when you can still pay. Nothing is left when it is over, so never write that there are days "after the grace period". A policy that "lapses" ends, so say "ends". When a policy pays on a death, the one who dies is "the insured person" and the one who is paid is "the family", never "you".`;

const THE = String.raw`(?:(?:the|your|this|a)\s+)?`;
const AFTER_GRACE = new RegExp(String.raw`\b(\d+)[ -](day|week|month|year)s?\b[^.;]{0,12}?\b(?:after|past|beyond|from|following)\s+${THE}(?:(?:end|expiry|last day)\s+of\s+${THE})?grace period`, "gi");
const timesAfterGrace = (text: string) => [...text.matchAll(AFTER_GRACE)].map(([, count, unit]) => `${count} ${unit!.toLowerCase()}`);
/** "Unpaid after the grace period of 30 days" is not "30 days after the grace period". Somebody would pay too late. */
function givesMoreTime(text: string, source: string): boolean {
  const own = timesAfterGrace(source);
  return timesAfterGrace(text).some((time) => !own.includes(time));
}

const YOU_DIED = /\b(?:your (?:own )?death|(?:if|when|once|after|in case) you (?:die|pass away|are dead))\b/i;
const YOU_ARE_PAID = /\b(?:gives?|pays?|sends?)\s+you\b|\byou(?:['’]ll| will| would| can| shall| are)?\s+(?:get|receive|be paid|paid)\b/i;
/** "Because of your death, they give you ₹5,00,000." */
const paysTheDead = (text: string) => text.split(/(?<!\bRs)[.;!?](?=\s|$)/i).some((part) => YOU_DIED.test(part) && YOU_ARE_PAID.test(part));

/** True if an English explanation makes one of these mistakes about its line. */
export const misreads = (text: string, source: string): boolean => givesMoreTime(text, source) || paysTheDead(text);

// Reads one line from a practice call with Sarvam Prism, for people who ask in their own way. Prism gives odds and never writes a word.
// It sees the line and the kind of offer, never a paper. practice-asked.ts puts its reading together with our own word lists.
import { spendOnPractice } from "./limits";
import type { Does, Hidden, Reading } from "./practice-asked";
import { ASKS, MAX_LINE } from "./practice-call";
import { SarvamError, type Sarvam } from "./sarvam";
import { ServiceError, type Deps } from "./service";
import { SITUATIONS, situations, type SituationId } from "./situations";

export type OfferKind = "sample" | "own" | SituationId;
const KINDS = ["sample", "own", ...SITUATIONS] as const satisfies readonly OfferKind[];

const SELLS: Readonly<Record<OfferKind, string>> = {
  sample: "a loan of Rs 80,000, paid back every month",
  own: "a loan",
  loan_app: "a loan of Rs 10,000, paid back all at once after 30 days",
  gold: "a loan of Rs 60,000 against the customer's gold jewellery, paid back all at once after 6 months",
  phone: "a mobile phone on monthly instalments",
  insurance: "a loan of Rs 1,00,000 together with an insurance policy",
};

/** What somebody may ask about. "Does the customer ask…" and "asks…" both go before these. */
const COSTS: Readonly<Record<Hidden, string>> = {
  fee: "if they have to pay a fee, any other charge or something first, or if something is cut from the money or kept back",
  received: "how much money really reaches them, in their hand or in their bank account",
  total: "how much they pay back in all, or what the whole deal costs them in the end",
  missed: "what happens if they pay late, miss a payment or can't pay",
  returned: "when or how they get their gold back",
  price: "what the phone costs if they pay for it all at once in cash",
  premium: "what the insurance costs them",
  choice: "if they must take the insurance, or can have the loan without it",
};
/** Everything else that a line may do. The agent has something to say to each. */
const OTHERWISE = {
  instalment: "asks how much they pay each month",
  months: "asks for how long they pay, or by when they have to pay",
  size: "asks how big the loan is, or how big a loan they can get",
  interest: "asks about the interest or its rate",
  earn: "asks what the agent or the company earns from it",
  catch: "asks if there is a catch or something hidden, without saying what",
  when: "asks when or how fast the money, or what they are buying, will come",
  cancel: "asks if they can cancel it or change their mind later",
  terms: "asks what the terms, rules or small print say, or to have it explained",
  who: "asks who is calling, which company, bank or office it is, or how the agent got their name or number",
  trust: "does not trust the agent, talks of fraud or of complaining, or asks for proof",
  worried: "is afraid or asks for help, or asks if the agent is a real person",
  hurry: "asks why there is such a hurry, or says that they feel pushed",
  writing: "wants it in writing, or wants to see or read the papers first",
  family: "wants to ask someone in their family first",
  think: "wants time to think, is busy, or will talk later",
  late: "can't afford it, has little or no income, or worries about being able to pay",
  lost: "did not understand",
  no: "refuses, or is not interested",
  yes: "agrees to take the offer, or tells the agent to go ahead",
  other: "asks about something that is not in this list, such as documents, branches or how to apply",
  chat: "greets, or says something that neither asks nor decides anything",
} as const satisfies Partial<Record<Does, string>>;

/** These only make sense for one kind of offer. Without them, "Where will you keep my gold?" looks like a question about getting it back. */
const ONLY_FOR: Partial<Readonly<Record<OfferKind, Partial<Readonly<Record<Does, string>>>>>> = {
  gold: { safe: "asks where their gold is kept, or if it is safe there" },
  insurance: { insurance: "asks what the insurance is for, who gets the money, or how it works" },
};

const WHICH = "A customer in India is on the phone with a pushy sales agent. What does the customer do with this line? It can be in any Indian language, also typed in English letters.";

export interface Odds { readonly asks: Partial<Readonly<Record<Hidden, number>>>; readonly does: Partial<Readonly<Record<Does, number>>> }

const costsOf = (kind: OfferKind): readonly Hidden[] => (kind === "sample" || kind === "own" ? ASKS : situations[kind].asks);

export async function oddsFor(sarvam: Pick<Sarvam, "weigh">, kind: OfferKind, line: string): Promise<Odds> {
  const costs = costsOf(kind);
  const { options, doubts } = await sarvam.weigh(
    { "the agent sells": SELLS[kind], "the customer says": line },
    { instructions: WHICH, options: { ...Object.fromEntries(costs.map((cost) => [cost, `asks ${COSTS[cost]}`])), ...ONLY_FOR[kind], ...OTHERWISE } as Record<Does, string> },
    Object.fromEntries(costs.map((cost) => [cost, `With this line, does the customer ask the agent ${COSTS[cost]}?`])) as Record<Hidden, string>,
  );
  return { asks: doubts, does: options };
}

/** At or above the first, Prism is sure that a cost was asked about. Down to the second, the line came close. At or below the last, it's sure that it wasn't. */
const SURE = 0.7;
const CLOSE = 0.45;
const SURELY_NOT = 0.3;
/** A cost must also have some part in what the line mostly does, because Prism says yes a little too easily when asked about one thing alone. */
const HAS_A_PART = 0.15;
const STANDS_OUT = 0.5;

/** Turns Prism's odds into what the page needs to know. */
export function readingOf({ asks, does }: Odds): Reading {
  const verdict = (id: Hidden, odds: number) => {
    if (odds >= SURE && (does[id] ?? 0) >= HAS_A_PART) return "yes";
    if (odds >= CLOSE) return "close";
    return odds <= SURELY_NOT ? "no" : undefined;
  };
  const verdicts = (Object.entries(asks) as [Hidden, number][]).flatMap(([id, odds]) => {
    const found = verdict(id, odds);
    return found ? [[id, found] as const] : [];
  });
  const [most] = (Object.entries(does) as [Does, number][]).toSorted(([, a], [, b]) => b - a);
  return { asks: Object.fromEntries(verdicts), does: most && most[1] >= STANDS_OUT ? most[0] : null };
}

/** What one line asks. The page can do without this, so every failure is only an error code. */
export async function readLine({ db, sarvam, now }: Deps, { offer, line }: Record<string, unknown>): Promise<Reading> {
  const kind = KINDS.find((one) => one === offer);
  const text = typeof line === "string" ? line.trim() : "";
  if (!kind || !text || text.length > MAX_LINE) throw new ServiceError("bad_request", 400);
  if (!(await spendOnPractice(db, now()))) throw new ServiceError("summary_paused", 503);
  try {
    return readingOf(await oddsFor(sarvam, kind, text));
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    console.error(error.message);
    throw new ServiceError("summary_unavailable", 503);
  }
}

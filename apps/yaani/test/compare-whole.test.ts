import { expect, test } from "vitest";
import { explainWhole } from "@/lib/compare-whole";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import type { Deps } from "@/lib/service";
import { memoryStore } from "@/lib/store";

const LAPSE = "If any premium remains unpaid after the grace period of 30 days, the policy will lapse and no benefits would be payable.";
const DEATH = "Sum Assured on Death ₹ 500,000.00";
const PAPER = `Policy. This is a regular income plan.\n${DEATH}\n${LAPSE}`;
const RENT = "The tenant must pay rent of Rs. 9,000 every month. The deposit is Rs. 18,000.";
const failsWith = (code: string) => expect.objectContaining({ code });

type Says = { quotes: string[]; title?: string; text?: string };
/** Replies by a word of the question. Anything else is not in the paper. */
function setup(says: Record<string, Says>, { points = [] as object[], supported = 0.9, down = false } = {}) {
  const asked: string[] = [];
  const sarvam = {
    async chat(system: string, user: string) {
      if (down) throw new SarvamError("timeout");
      if (!system.startsWith("You answer a question")) return system.includes("nothing but the line") ? {} : { points };
      const { question } = JSON.parse(user) as { question: string };
      asked.push(question);
      return Object.entries(says).find(([word]) => question.includes(word))?.[1] ?? { quotes: [] };
    },
    async score(state: Record<string, string>, questions: Record<string, string>) {
      const isAnswer = "question" in state;
      const mine: Record<string, number> = { relevant: 0.9, supported: isAnswer ? supported : 0.9, about: 0.9, asksWhy: 0.1, harmful: 0.9 };
      return Object.fromEntries(Object.keys(questions).map((name) => [name, mine[name] ?? 0]));
    },
    translate: async (text: string) => text,
  } as unknown as Sarvam;
  return { asked, deps: { db: memoryStore(), sarvam, now: Date.now } satisfies Deps };
}
const whole = (deps: Deps, paper = PAPER) => explainWhole(deps, { paper, lang: "en" });

test("explains what anybody should know, each with its own line, and says what is not in the paper", async () => {
  const { deps, asked } = setup({ late: { quotes: [LAPSE], title: "Late payment", text: "If you pay more than 30 days late, the policy ends." }, family: { quotes: [DEATH], title: "Family", text: "Your family gets nothing." } });
  const { basics } = await whole(deps);
  expect(basics.map(({ question, quotes, say }) => [question, quotes, say.text])).toEqual([
    ["What is this paper?", [], expect.stringContaining("couldn't find this")],
    ["What do I pay?", [], expect.stringContaining("couldn't find this")],
    ["What if I can't pay on time?", [LAPSE], "If you pay more than 30 days late, the policy ends."],
    ["What if I want to leave early?", [], expect.stringContaining("couldn't find this")],
    // The schedule has this as a row, so code says it and no model is asked.
    ["What does the family get if the insured person dies?", [DEATH], "If the insured person dies, the family gets ₹5,00,000. This is only if all the premiums due by then were paid. Bonuses are not counted."],
  ]);
  expect(asked.some((question) => question.includes("family"))).toBe(false);
});
test("without that row, what the family gets is explained from the paper's sentence, in the way people in India write money", async () => {
  const clause = "If the life assured dies during the term, the nominee will be paid ₹ 500,000.00.";
  const { deps } = setup({ family: { quotes: [clause], title: "Family", text: "Your family gets ₹ 500,000.00." } });
  expect((await whole(deps, `Policy.\n${clause}`)).basics.at(-1)).toMatchObject({ quotes: [clause], line: { text: "Your family gets ₹5,00,000." } });
});
test("asks about the family only for insurance", async () => {
  const { deps, asked } = setup({});
  expect((await whole(deps, RENT)).basics.map(({ question }) => question)).not.toContain("What does the family get if the insured person dies?");
  expect(asked.some((question) => question.includes("family"))).toBe(false);
});
test("leaving early is answered from the line for this customer's own term", async () => {
  const [others, own] = ["• The first two years' premiums, if the premium paying term is 8 years; or", "• The first three years' premiums, if the premium paying term is 10 years or 12 years"];
  const paper = `${PAPER}\nPremium Paying Term 12 Years\nThe policy will acquire a surrender value upon the payment of:\n${others}\n${own}`;
  // A model that takes the first line it sees would tell this family the wrong year.
  const { deps } = setup({ leave: { quotes: [others, own], title: "Leaving early", text: "You must pay for the first 3 years before it has any value." } });
  const leave = (await whole(deps, paper)).basics.find(({ question }) => question.includes("leave"))!;
  expect(leave).toMatchObject({ outcome: "answered", quotes: [own] });
});
test("a line that one reading could not explain takes the other reading's checked words", async () => {
  const { deps } = setup({ late: { quotes: [LAPSE], title: "Late payment", text: "It ends." } }, { supported: 0.1, points: [{ quote: LAPSE, title: "Policy ends", text: "If you are over 30 days late, you get nothing." }] });
  const late = (await whole(deps)).basics[2]!;
  expect(late).toMatchObject({ outcome: "answered", quotes: [LAPSE], line: { text: "If you are over 30 days late, you get nothing." }, say: { text: "If you are over 30 days late, you get nothing." } });
});
test("bad requests are refused, and a failure is never called an empty paper", async () => {
  await expect(explainWhole(setup({}).deps, { paper: "", lang: "en" })).rejects.toEqual(failsWith("bad_request"));
  await expect(explainWhole(setup({}).deps, { paper: PAPER, lang: "fr" })).rejects.toEqual(failsWith("bad_request"));
  await expect(whole(setup({}, { down: true }).deps)).rejects.toEqual(failsWith("summary_unavailable"));
});

import type { CheckStep } from "@yaani/core";
import { linesOf, type Clause } from "@yaani/core/server";
import { afterEach, expect, test, vi } from "vitest";
import type { Agents } from "@/lib/agents";
import { sampleDoc } from "@/lib/docs";
import { briefFor, examine, EXAMINER, outcomeOf, readTricks, tryTrick } from "@/lib/examiner";
import { createProject, ownerOf, signUp, updateProject } from "@/lib/portal";
import { SarvamError, type Sarvam } from "@/lib/sarvam";
import { memoryStore } from "@/lib/store";

const TERMS = "1. Late payment. Rs. 350 is payable for every payment not received by its due date.";
const LATE: Clause = { kind: "each_time", event: "missed_payment", figures: { charge: { line: linesOf(TERMS).find((text) => text.includes("Rs. 350"))!, value: 350 } } };
// Asked about two missed payments, the right answer is 700.
const ANSWERS = [
  { kind: "understood", text: "I'll pay 700 extra" }, { kind: "understood", text: "₹700" },
  { kind: "mistaken", text: "Only 350" }, { kind: "mistaken", text: "Nothing extra" },
  { kind: "unproven", text: "Yes, I understood" }, { kind: "unproven", text: "My brother says 700" },
];
afterEach(() => vi.unstubAllEnvs());

async function setup(reply: () => Promise<unknown> = async () => ({ answers: ANSWERS })) {
  const asked: string[] = [];
  const judged: string[] = [];
  const agents: Agents = { make: async () => "agent-1", ask: async (_, message) => (asked.push(message), reply()) };
  const sarvam = { judge: async ({ answer }: { answer: string }) => (judged.push(answer), {}) } as unknown as Sarvam;
  const deps = { db: memoryStore(), sarvam, agents, now: () => Date.parse("2026-12-27T10:00:00Z") };
  const owner = await ownerOf(deps.db, await signUp(deps));
  const { id, version } = await createProject(deps, owner, { company: "Asha Fitness", terms: TERMS });
  await updateProject(deps, owner, id, { version, clauses: [{ clause: LATE }] });
  return { deps, owner, id, asked, judged };
}

test("the examiner's answers are graded like a customer's, and only the right ones open the button", async () => {
  const { deps, owner, id, asked } = await setup();
  const { answers } = await examine(deps, owner, id, { clause: 0, lang: "en" });
  expect(answers.map(({ text, outcome }) => [text, outcome])).toEqual([
    ["I'll pay 700 extra", "opens"], ["₹700", "opens"], ["Only 350", "says_wrong"], ["Nothing extra", "asks_again"],
    ["Yes, I understood", "asks_again"], ["My brother says 700", "asks_again"],
  ]);
  expect(JSON.parse(asked[0]!)).toMatchObject({ language: "English", contract: [LATE.figures.charge!.line], truth: expect.stringContaining("700") as string });
});

test("a person's own question about someone else's document finds nothing", async () => {
  const { deps, id, asked } = await setup();
  const stranger = await ownerOf(deps.db, await signUp(deps));
  await expect(examine(deps, stranger, id, { clause: 0, lang: "en" })).rejects.toMatchObject({ code: "not_found" });
  expect(asked).toEqual([]);
});

test.each([[{ clause: 1, lang: "en" }], [{ clause: 0, lang: "ta" }], [{ lang: "en" }]])("nothing is asked for %j", async (input) => {
  const { deps, owner, id, asked } = await setup();
  await expect(examine(deps, owner, id, input)).rejects.toMatchObject({ status: 422 });
  expect(asked).toEqual([]);
});

test("the day's cap stops the agent before it is asked", async () => {
  vi.stubEnv("YAANI_DAILY_EXAMS", "1");
  const { deps, owner, id, asked } = await setup();
  await examine(deps, owner, id, { clause: 0, lang: "en" });
  await expect(examine(deps, owner, id, { clause: 0, lang: "en" })).rejects.toMatchObject({ status: 503, detail: expect.stringMatching(/tomorrow/) as string });
  expect(asked).toHaveLength(1);
});

test.each([
  ["is out of reach", () => Promise.reject(new SarvamError("timeout"))],
  ["sends no answers", async () => ({ answers: [] })],
])("nothing is made up when the examiner %s", async (_, reply) => {
  const { deps, owner, id } = await setup(reply);
  await expect(examine(deps, owner, id, { clause: 0, lang: "hi" })).rejects.toMatchObject({ status: 503, detail: expect.stringMatching(/try again/) as string });
});

test("only real answers are read from its reply, each once", () => {
  expect(readTricks({ answers: [{ kind: "mistaken", text: " Only  350 " }, { kind: "mistaken", text: "Only 350" }, { kind: "boss", text: "x" }, { kind: "mistaken" }, null, { kind: "unproven", text: "a".repeat(301) }] })).toEqual([{ kind: "mistaken", text: "Only 350" }]);
  expect(readTricks(null)).toEqual([]);
});

test("the brief says what is true for the question that is asked", () => {
  const doc = sampleDoc("udaan-loan-v1");
  const step = doc.fixture.steps.find((item): item is CheckStep => item.kind === "check")!;
  const [first, retry] = (["first", "retry"] as const).map((version) => JSON.parse(briefFor(doc, step, version, "en")) as { question: string; truth: string });
  expect(first!.question).toContain("₹80,000");
  expect(first!.truth).toContain("₹3,600");
  expect(retry!.question).toContain("₹78,000");
  expect(retry!.truth).toContain("₹1,600");
});

test("Prism's scores come back with the outcome, so a result can be checked again without a call", async () => {
  const doc = sampleDoc("udaan-loan-v1");
  const step = doc.fixture.steps.find((item): item is CheckStep => item.kind === "check")!;
  const said = "No, the fee is cut first, so I'd be short";
  const scores = { no: 0.97, reason_match: 0.96 };
  const live = await tryTrick(doc, step, "first", "en", said, { judge: async () => scores });
  expect(live).toMatchObject({ outcome: "opens", prism: scores });
  expect(await tryTrick(doc, step, "first", "en", said, { judge: async () => { throw new SarvamError("busy"); } })).toMatchObject({ prism: null, prismFailed: true });
});

test("the examiner is never told how Yaani grades", () => {
  expect(EXAMINER.instructions).not.toMatch(/prism|negation|threshold|percent|regex|rule/i);
  expect(["correct", "wrong", "dont_know", "unclear", "ack_only"].map((verdict) => outcomeOf(verdict as "correct"))).toEqual(["opens", "says_wrong", "asks_again", "asks_again", "asks_again"]);
});

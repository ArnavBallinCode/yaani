import { loanFixture } from "@yaani/core/server";
import typed from "../app/benchmarks/current.json";
import audio from "../app/benchmarks/voice.json";
import { origin, description, repo } from "./discovery";
import { opening } from "./opening";
import { hasVoice, htmlLang, READ_LANGS } from "./summary-view";

const { amount, fee, received } = loanFixture.facts;
if (amount.value - fee.value !== received.value) throw new Error("Inconsistent sample loan");

function counts(row: typeof typed.combined) {
  return {
    correctReplies: row.positive, acceptedImmediately: row.passed,
    wrongOrUncertainReplies: row.negative, falsePasses: row.unsafe,
  };
}

// Keep the raw evaluation set out of the app. tests/chatbot.test.ts checks
// these totals and the one synthetic example against every saved decision.
export const firstDecisions = {
  url: origin + "/benchmarks#comparison",
  methods: repo + "/blob/main/docs/EVIDENCE.md#what-if-a-chatbot-decided",
  data: repo + "/blob/main/tests/chatbot.jsonl",
  reproduction: "npm test -- tests/chatbot.test.ts",
  limits: "AI-generated replies with AI-assisted labels. These are saved first decisions across development rounds. They do not measure human understanding or savings.",
  languages: 11,
  insufficientReplies: 1078,
  correctReplies: 576,
  systems: [
    { id: "yaani", name: "Yaani", falsePasses: 1, acceptedCorrectly: 314 },
    { id: "sarvam-105b", name: "Sarvam 105B", falsePasses: 34, acceptedCorrectly: 573 },
    { id: "sarvam-105b-conversations", name: "105B Conversations", falsePasses: 159, acceptedCorrectly: 574 },
  ],
  missedGuess: "I guess the extra charge is around a thousand.",
} as const;

// Only published examples and counts. Never read sessions or user documents.
export const evidence = {
  schemaVersion: 1, name: "Yaani", description, repository: repo, website: origin,
  readerLanguages: READ_LANGS.map(htmlLang),
  spokenReaderLanguages: READ_LANGS.filter(hasVoice).map(htmlLang),
  sample: {
    fictional: true, url: origin + "/demo/agreement", pdf: origin + "/udaan-agreement.pdf",
    section: "B. Loan schedule", quote: opening.line, currency: "INR",
    approved: amount.value, deducted: fee.value, deposited: received.value,
    check: "Tick the box. Signing stays locked. Apply the terms to a course bill and missed payments. Passing leaves signing optional.",
  },
  scope: "Only an integrated site can require a verified check. The browser extension offers personal practice. A pass covers specific questions, not complete comprehension.",
  sarvam: {
    walkthrough: origin + "/sarvam",
    voice: "Saaras transcribes speech, Bulbul reads aloud and Prism can assess reasoning. Code checks the amounts.",
    documents: "Document AI reads scans. Sarvam 105B helps identify clauses. Features use different services.",
  },
  results: {
    source: origin + "/benchmarks",
    limits: "Scripted regression cases, not participant outcomes. Sets can overlap. Do not pool them or infer savings.",
    firstDecisions,
    offlineTyped: counts(typed.combined),
    revisedWording: counts(typed.wording),
    originalAudio: audio.rows.filter(row => row.name !== "Typed").map(row => ({ condition: row.name, ...counts(row) })),
    amountOnlyAudio: counts(audio.short),
    reproduction: "npm test -- apps/yaani/test/loan-replay.test.ts tests/new-wording.test.ts",
    reproductionScope: "Offline typed checks only. Audio figures are historical observations.",
  },
  community: {
    url: origin + "/film/community",
    captions: origin + "/yaani-community.en.vtt",
    observation: "Two people asked four questions across different loan examples. Yaani could not find a date for returning documents. Pauses were trimmed.",
    limits: "Community comments came from a separate exchange. No measured comprehension gains or savings.",
  },
  field: { url: origin + "/film/field", observation: "A first-time user asked about a policy in Hindi. The clip ends during the reply. The later clarification test used a fictional policy." },
};

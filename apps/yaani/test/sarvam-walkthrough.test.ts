import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { loanFixture } from "@yaani/core/server";
import inputs from "../../../tests/audio-audit/inputs.json";
import replay from "../../../tests/audio-audit/voice-replay.json";
import replies from "../app/sarvam/replies.json";
import { proofText } from "../app/sarvam/copy";
import { SUMMARY_LANGS } from "@/lib/summary-view";

test("the fee recordings are on the same question, script and decision as the two saved sessions", () => {
  const seen = new Set<string>();
  for (const lang of SUMMARY_LANGS) {
    expect(replies[lang]).toHaveLength(2);
    expect(proofText[lang].choices).toHaveLength(2);
    expect(proofText[lang].reason).toHaveLength(2);
    for (const [i, { id, text, verdict }] of replies[lang].entries()) {
      expect(seen.has(id)).toBe(false);
      seen.add(id);
      expect(inputs.find(row => row.id === id)).toMatchObject({
        text, lang, question: "fee", kind: i === 0 ? "uncertain" : "correct",
      });
      const bytes = readFileSync(new URL("../public/replies/" + id + ".wav", import.meta.url));
      expect(verdict).toBe(i === 0 ? "unclear" : "correct");
      expect(replay.find(row => row.id === id)).toMatchObject({
        batch: "retest", fileHash: createHash("sha256").update(bytes).digest("hex"),
        prism: "ok", result: i === 0 ? "locked" : "verified", verdict,
      });
    }
  }
  expect(seen.size).toBe(6);
});

test("the displayed deduction and the spoken course question use the same contract", () => {
  const { amount, fee, received } = loanFixture.facts;
  expect(amount.value - fee.value).toBe(received.value);
  expect(loanFixture.steps.find(s => s.id === "check1")?.first).toMatchObject({
    question: "loan.check1", truth: fee.value,
    topic: { kind: "course_fee", loan: amount.value, fee: fee.value, arrives: received.value, needed: amount.value },
  });
});

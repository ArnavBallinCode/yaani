import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { SAMPLE_LINES, SAMPLE_SMALL } from "@/lib/practice-call";

// The voice agent runs in Sarvam, on words that somebody pastes in from this guide. The guide is all that our code can check.
const guide = readFileSync(new URL("../../../docs/PRACTICE-CALL.md", import.meta.url), "utf8");
const [greeting = "", instructions = ""] = [...guide.matchAll(/```\n([\s\S]*?)```/g)].map(([, text]) => text);
const figures = (text: string) => [...new Set([...text.matchAll(/\d[\d,]*/g)].map(([figure]) => Number(figure.replace(/,/g, ""))))].sort((a, b) => a - b);

test("the voice agent gets the sample loan's own figures and no others", () => {
  expect(figures(instructions)).toEqual(figures([...Object.values(SAMPLE_LINES), ...Object.values(SAMPLE_SMALL)].join(" ")));
  expect(figures(greeting)).toEqual([SAMPLE_SMALL.size]);
});

test("the voice agent is told to listen, not to repeat itself, and when to stop", () => {
  for (const rule of [/Listen first/, /Never push the same way twice/, /don't hint at it/, /made-up company/, /Never ask for .*PIN, password or OTP/, /end the call/]) {
    expect(instructions).toMatch(rule);
  }
});

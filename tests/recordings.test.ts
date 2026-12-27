// The lines people hear most are recorded ahead of time. A changed line without a new recording would show one thing and say another.
import { createHash } from "node:crypto";
import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import * as core from "../packages/core/src/index";
import * as server from "../packages/core/src/server";
import type { CheckLang } from "../packages/core/src/types";
import cues from "../apps/yaani/audio/cues.json";
import manifest from "../apps/yaani/audio/manifest.json";
import { VOICES } from "../apps/yaani/lib/sarvam";
// @ts-expect-error A plain script, shared with make-audio.mjs.
import { recordedLines } from "../scripts/lines.mjs";

interface Line { readonly clip: string; readonly lang: CheckLang; readonly said: string; readonly starts: readonly string[] }

const folder = new URL("../apps/yaani/audio/", import.meta.url);
const lines = (await recordedLines(async (path: string) => (path.endsWith("server.ts") ? server : core))) as Line[];
const names = lines.map(({ lang, clip }) => `${lang}/${clip}`);
const saved = manifest as Readonly<Record<string, string>>;

test("every recording was made from the words that are on the screen today", () => {
  const print = ({ said, lang }: Line) => createHash("sha256").update(`${VOICES[lang]}|${said}`).digest("hex").slice(0, 16);
  expect(lines.filter((line) => saved[`${line.lang}/${line.clip}`] !== print(line)).map(({ lang, clip }) => `${lang}/${clip}`)).toEqual([]);
});

test("every line has its file and its timing, and there are no others", () => {
  const files = readdirSync(folder, { recursive: true }).map(String).filter((file) => file.endsWith(".mp3")).map((file) => file.replaceAll("\\", "/").slice(0, -4));
  for (const found of [files, Object.keys(saved), Object.keys(cues)]) expect([...found].sort()).toEqual([...names].sort());
});

test("the pen has a time for each amount it points to", () => {
  const timed = cues as Readonly<Record<string, { readonly at?: readonly number[] }>>;
  expect(lines.filter(({ lang, clip, starts }) => (timed[`${lang}/${clip}`]?.at ?? []).length !== starts.length).map(({ lang, clip }) => `${lang}/${clip}`)).toEqual([]);
});

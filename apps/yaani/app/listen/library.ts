import type { SummaryLang } from "@/lib/summary-view";
import clips from "./clips.json";

type ClipId = keyof typeof clips;
type Pair = readonly [ClipId, ClipId];
type Round = Record<SummaryLang, Pair> & { question: "two" | "three" };

// The order varies by language. Judge the wording separately from Yaani's
// saved verdict so a missed correct answer stays visible.
export const rounds = [
  { question: "two", en: ["en35", "en27"], hi: ["hi24", "hi36"], mr: ["mr36", "mr27"] },
  { question: "two", en: ["en39", "en30"], hi: ["hi31", "hi39"], mr: ["mr40", "mr31"] },
  { question: "three", en: ["en43", "en47"], hi: ["hi45", "hi48"], mr: ["mr45", "mr43"] },
] as const satisfies readonly Round[];

export function recording(id: ClipId) {
  const clip = clips[id];
  return { id, ...clip, right: clip.kind === "correct", passed: clip.verdict === "correct" };
}
